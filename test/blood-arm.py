"""Run our APK's Blood town export using an ARM64 CPU emulator.

Usage: node test/blood-packets.mjs | python3 test/blood-arm.py path.apk
Requires unicorn==2.1.4 and pyelftools==0.32 on the test host. This is a
single-threaded functional check. It supplies a minimal libc adapter for
the compiler runtime. It does not simulate Android, JNI or phone speed.
"""
from base64 import b64decode
from io import BytesIO
from struct import pack, unpack
import sys
from zipfile import ZipFile

from elftools.elf.elffile import ELFFile
from unicorn import Uc, UC_ARCH_ARM64, UC_HOOK_CODE, UC_MODE_ARM
from unicorn.arm64_const import (
    UC_ARM64_REG_LR, UC_ARM64_REG_SP, UC_ARM64_REG_X0, UC_ARM64_REG_PC,
)

BASE = 0x100000
IMPORTS = 0x200000
RETURN = 0x210000
STACK = 0x300000
META = 0x410000
PAGES = 0x420000
HEAP = 0x600000
END = 0x2000000


class Engine:
    def __init__(self, blob):
        elf = ELFFile(BytesIO(blob))
        assert elf['e_machine'] == 'EM_AARCH64' and elf.little_endian
        self.cpu = u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
        u.mem_map(BASE, END - BASE)
        u.reg_write(UC_ARM64_REG_SP, STACK + 0xff000)
        self.top = HEAP
        self.tls = {}
        self.once = set()
        self.imports = {}
        symbols = elf.get_section_by_name('.dynsym')
        self.exports = {s.name: BASE+s['st_value'] for s in symbols.iter_symbols() if s['st_value']}
        for seg in elf.iter_segments():
            if seg['p_type'] == 'PT_LOAD':
                assert seg['p_vaddr'] + seg['p_memsz'] < IMPORTS - BASE
                u.mem_write(BASE+seg['p_vaddr'], seg.data())
        for group in ['.rela.dyn', '.rela.plt']:
            for rel in elf.get_section_by_name(group).iter_relocations():
                typ = rel['r_info_type']
                if typ == 1027:  # R_AARCH64_RELATIVE
                    addr = BASE + rel['r_addend']
                else:
                    assert typ in (1025, 1026)
                    symbol = symbols.get_symbol(rel['r_info_sym'])
                    name = symbol.name
                    if name == 'environ':
                        addr = self.alloc(8)
                    elif symbol['st_value']:
                        addr = self.exports[name]
                    else:
                        addr = IMPORTS + 4 * len(self.imports)
                        self.imports[addr] = name
                        u.mem_write(addr, bytes.fromhex('c0035fd6'))  # ret
                u.mem_write(BASE+rel['r_offset'], pack('<Q', addr))
        u.hook_add(UC_HOOK_CODE, self.libc, begin=IMPORTS, end=RETURN-1)

    def alloc(self, size, alignment=16):
        ptr = (self.top+alignment-1) & -alignment
        self.top = ptr + max(1, size)
        assert self.top <= END
        return ptr

    def libc(self, u, address, size, ctx):
        # Only model the successful, non-throwing path. Any unexpected
        # library call, trap or attempted I/O must fail this test.
        name = self.imports[address]
        a, b, c, d = [u.reg_read(UC_ARM64_REG_X0+i) for i in range(4)]
        result = 0
        if name == 'pthread_once':
            if a not in self.once:
                self.once.add(a)
                u.reg_write(UC_ARM64_REG_PC, b)
                return
        elif name == 'pthread_key_create':
            key = 1 + len(self.tls)
            self.tls[key] = 0
            u.mem_write(a, pack('<I', key))
        elif name == 'pthread_setspecific':
            self.tls[a] = b
        elif name == 'pthread_getspecific':
            result = self.tls[a]
        elif name == 'pthread_self':
            result = 1
        elif name == 'posix_memalign':
            u.mem_write(a, pack('<Q', self.alloc(c, b)))
        elif name == 'malloc':
            result = self.alloc(a)
        elif name == 'mmap':
            result = self.alloc(b, 16384)
        elif name in ('dlsym', 'dlerror'):
            # Optional host extensions are unavailable in this fixture.
            result = 0
        elif name == 'memchr':
            index = bytes(u.mem_read(a, c)).find(bytes([b & 255]))
            result = 0 if index < 0 else a + index
        elif name == 'memcpy':
            u.mem_write(a, bytes(u.mem_read(b, c)))
            result = a
        elif name == 'memset':
            u.mem_write(a, bytes([b & 255])*c)
            result = a
        elif name in ('getpagesize', 'getauxval'):
            result = 16384 if name == 'getpagesize' or a == 6 else 0
        elif name in ('_setjmp', 'free', 'munmap', 'pthread_mutex_lock', 'pthread_mutex_unlock'):
            pass
        else:
            raise AssertionError(f'Unexpected runtime call {name}({a}, {b}, {c}, {d})')
        u.reg_write(UC_ARM64_REG_X0, result)

    def run(self, name, *args):
        u = self.cpu
        for i, value in enumerate(args):
            u.reg_write(UC_ARM64_REG_X0+i, value)
        u.reg_write(UC_ARM64_REG_LR, RETURN)
        u.emu_start(self.exports[name], RETURN, timeout=180_000_000)
        assert u.reg_read(UC_ARM64_REG_PC) == RETURN, f'{name} timed out'
        return u.reg_read(UC_ARM64_REG_X0) & 0xffffffff

    def simulate(self, header, old, expected):
        u = self.cpu
        meta = unpack('<208I', header)
        n = meta[11]
        stride = 24*((meta[1]+119)//120)
        assert 0 < n <= 120 and 0 < stride <= 417*24
        u.mem_write(META, header)
        pages = bytearray(stride*n)
        off = 0
        for i in range(n):
            length = 24*meta[88+i]
            pages[stride*i:stride*i+length] = old[off:off+length]
            off += length
        assert off == len(old)
        u.mem_write(PAGES, bytes(pages))
        assert self.run('blood_thread_enter') == 0
        assert self.run('ember_town', META, 208, PAGES, len(pages)) == 0
        assert self.run('blood_last_trap_code') == 0
        self.run('blood_thread_leave')
        header = bytes(u.mem_read(META, 832))
        assert header == expected[:832], 'ARM64 town header differed'
        fields = unpack('<208I', header)
        got = b''.join(u.mem_read(PAGES+i*stride, 24*fields[88+i]) for i in range(n))
        assert got == expected[832:], 'ARM64 resident pages differed'
        return fields[14]


if __name__ == '__main__':
    path = sys.argv[1]
    if path.endswith('.apk'):
        with ZipFile(path) as apk:
            sim = Engine(apk.read('lib/arm64-v8a/libembersim.so'))
    else:
        with open(path, 'rb') as file:
            sim = Engine(file.read())
    assert sim.run('blood_thread_enter') == 0
    assert sim.run('ember_abi') == 1 and sim.run('ember_scatter', 1) == 1753845952
    sim.run('blood_thread_leave')
    count = turns = 0
    for line in sys.stdin.buffer:
        before = b64decode(line.strip(), validate=True)
        resident = b64decode(next(sys.stdin.buffer).strip(), validate=True)
        reply = next(sys.stdin.buffer).strip()
        after = b64decode(reply[:1112], validate=True) + b64decode(reply[1112:], validate=True)
        turns += sim.simulate(before, resident, after)
        count += 1
    print('ARM64 matched', count, 'packets and', turns, 'resident decisions')
    expected = 30 if '--month' in sys.argv[2:] else 19
    assert count == expected,(count, expected)
