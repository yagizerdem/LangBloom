package expo.modules.duixavatar

import ai.guiji.duix.sdk.client.VirtualModelUtil
import android.app.ActivityManager
import android.content.Context
import android.os.Build
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class DuixAvatarModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("React context is not available")

  override fun definition() = ModuleDefinition {
    Name("DuixAvatar")

    Events("onDownloadProgress")

    // Raw device facts; the JS side decides whether the avatar is allowed.
    Function("getDeviceInfo") {
      val activityManager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      val memory = ActivityManager.MemoryInfo().also { activityManager.getMemoryInfo(it) }
      mapOf(
        "sdkInt" to Build.VERSION.SDK_INT,
        "abis" to Build.SUPPORTED_ABIS.toList(),
        "totalMemoryBytes" to memory.totalMem,
        "availableMemoryBytes" to memory.availMem,
        "socModel" to if (Build.VERSION.SDK_INT >= 31) Build.SOC_MODEL else null,
      )
    }

    Function("isBaseConfigReady") {
      VirtualModelUtil.checkBaseConfig(context)
    }

    Function("isModelReady") { modelUrl: String ->
      VirtualModelUtil.checkModel(context, modelUrl)
    }

    // Downloads and unzips the shared base config (gj_dh_res) and one avatar model, skipping
    // whatever is already on disk. Progress is reported through onDownloadProgress.
    AsyncFunction("ensureResources") { baseConfigUrl: String, modelUrl: String, promise: Promise ->
      val ctx = context
      val downloadModel = {
        if (VirtualModelUtil.checkModel(ctx, modelUrl)) {
          promise.resolve(null)
        } else {
          VirtualModelUtil.modelDownload(ctx, modelUrl, callback("model", promise) { promise.resolve(null) })
        }
      }
      if (VirtualModelUtil.checkBaseConfig(ctx)) {
        downloadModel()
      } else {
        VirtualModelUtil.baseConfigDownload(ctx, baseConfigUrl, callback("baseConfig", promise) { downloadModel() })
      }
    }

    View(DuixAvatarView::class) {
      Events("onReady", "onError", "onPlayStart", "onPlayEnd", "onRenderStats")

      Prop("modelUrl") { view: DuixAvatarView, modelUrl: String? ->
        view.setModelUrl(modelUrl)
      }

      AsyncFunction("playWav") { view: DuixAvatarView, path: String ->
        view.playWav(path)
      }

      AsyncFunction("startPush") { view: DuixAvatarView ->
        view.duix?.startPush()
      }

      // 16 kHz, mono, 16-bit little-endian PCM, base64-encoded.
      AsyncFunction("pushPcm") { view: DuixAvatarView, base64: String ->
        view.pushPcm(base64)
      }

      AsyncFunction("stopPush") { view: DuixAvatarView ->
        view.duix?.stopPush()
      }

      AsyncFunction("stopAudio") { view: DuixAvatarView ->
        view.duix?.stopAudio() ?: false
      }

      AsyncFunction("setVolume") { view: DuixAvatarView, volume: Float ->
        view.duix?.setVolume(volume)
      }

      OnViewDestroys { view: DuixAvatarView ->
        view.release()
      }
    }
  }

  private fun callback(
    stage: String,
    promise: Promise,
    onComplete: () -> Unit,
  ) = object : VirtualModelUtil.ModelDownloadCallback {
    override fun onDownloadProgress(url: String, current: Long, total: Long) {
      sendEvent("onDownloadProgress", mapOf("stage" to stage, "phase" to "download", "current" to current, "total" to total))
    }

    override fun onUnzipProgress(url: String, current: Long, total: Long) {
      sendEvent("onDownloadProgress", mapOf("stage" to stage, "phase" to "unzip", "current" to current, "total" to total))
    }

    override fun onDownloadComplete(url: String, dir: File) {
      onComplete()
    }

    override fun onDownloadFail(url: String, code: Int, msg: String) {
      promise.reject(CodedException("ERR_DUIX_DOWNLOAD", "$stage download failed ($code): $msg", null))
    }
  }
}
