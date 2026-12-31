// This is only the JNI boundary. All choices and updates execute in Blood.
#include <jni.h>
#include <stdint.h>
#include "sim.h"

JNIEXPORT jint JNICALL Java_app_fableweave_BloodEngine_version(JNIEnv *env, jclass cls) {
    (void)env;
    (void)cls;
    if (blood_thread_enter() != 0) return 0;
    uint32_t version = ember_abi();
    if (blood_last_trap_code() != 0 || ember_scatter(1) != 1753845952u || blood_last_trap_code() != 0) version = 0;
    blood_thread_leave();
    return (jint)version;
}

JNIEXPORT jint JNICALL Java_app_fableweave_BloodEngine_simulate(JNIEnv *env, jclass cls, jintArray header, jbyteArray bytes) {
    (void)cls;
    if (!header || !bytes || (*env)->GetArrayLength(env, header) != 208) return -1;
    jsize size = (*env)->GetArrayLength(env, bytes);
    if (size < 1 || size > 120*417*24) return -2;
    // Never hold a critical JVM array across a simulation. All updates go
    // back to Java-owned temporary buffers only when the operation succeeds.
    uint32_t meta[208];
    (*env)->GetIntArrayRegion(env, header, 0, 208, (jint *)meta);
    if ((*env)->ExceptionCheck(env)) return -3;
    jbyte *pages = (*env)->GetByteArrayElements(env, bytes, NULL);
    if (!pages) return -4;
    int32_t code = -5;
    if (blood_thread_enter() == 0) {
        code = ember_town(meta, 208, (uint8_t *)pages, (size_t)size);
        if (blood_last_trap_code() != 0) code = -6;
        blood_thread_leave();
    }
    (*env)->ReleaseByteArrayElements(env, bytes, pages, code == 0 ? 0 : JNI_ABORT);
    if (code == 0) (*env)->SetIntArrayRegion(env, header, 0, 208, (const jint *)meta);
    return (jint)code;
}
