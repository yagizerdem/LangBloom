package expo.modules.duixavatar

import ai.guiji.duix.sdk.client.Constant
import ai.guiji.duix.sdk.client.DUIX
import ai.guiji.duix.sdk.client.render.DUIXRenderer
import ai.guiji.duix.sdk.client.render.DUIXTextureView
import android.content.Context
import android.opengl.GLSurfaceView
import android.os.SystemClock
import android.util.Base64
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

class DuixAvatarView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true

  private val onReady by EventDispatcher<Map<String, Any?>>()
  private val onError by EventDispatcher<Map<String, Any?>>()
  private val onPlayStart by EventDispatcher<Map<String, Any?>>()
  private val onPlayEnd by EventDispatcher<Map<String, Any?>>()
  private val onRenderStats by EventDispatcher<Map<String, Any?>>()

  private val textureView = DUIXTextureView(context).apply {
    setEGLContextClientVersion(2)
    setEGLConfigChooser(8, 8, 8, 8, 16, 0)
    isOpaque = false
  }
  private val renderer = DUIXRenderer(context, textureView)

  var duix: DUIX? = null
    private set
  private var modelUrl: String? = null

  // Render stats aggregated over ~1 s windows; used for the device benchmark.
  private var statsWindowStart = 0L
  private var statsFrames = 0
  private var statsRenderMs = 0L

  init {
    textureView.setRenderer(renderer)
    textureView.setRenderMode(GLSurfaceView.RENDERMODE_WHEN_DIRTY)
    addView(textureView, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
  }

  fun setModelUrl(url: String?) {
    if (url == modelUrl) return
    modelUrl = url
    duix?.release()
    duix = null
    if (url.isNullOrEmpty()) return

    val instance = DUIX(context, url, renderer) { event, msg, _ ->
      post {
        when (event) {
          Constant.CALLBACK_EVENT_INIT_READY -> onReady(emptyMap())
          Constant.CALLBACK_EVENT_INIT_ERROR -> onError(mapOf("stage" to "init", "message" to msg))
          Constant.CALLBACK_EVENT_AUDIO_PLAY_START -> onPlayStart(emptyMap())
          Constant.CALLBACK_EVENT_AUDIO_PLAY_END -> onPlayEnd(emptyMap())
          Constant.CALLBACK_EVENT_AUDIO_PLAY_ERROR -> onError(mapOf("stage" to "audio", "message" to msg))
        }
      }
    }
    instance.setReporter { _, _, useTime -> recordFrame(useTime) }
    instance.init()
    duix = instance
  }

  fun playWav(path: String) {
    duix?.playAudio(path.removePrefix("file://"))
  }

  fun pushPcm(base64: String) {
    duix?.pushPcm(Base64.decode(base64, Base64.NO_WRAP))
  }

  fun release() {
    duix?.release()
    duix = null
    modelUrl = null
  }

  private fun recordFrame(renderMs: Long) {
    val now = SystemClock.elapsedRealtime()
    if (statsWindowStart == 0L) statsWindowStart = now
    statsFrames++
    statsRenderMs += renderMs
    val elapsed = now - statsWindowStart
    if (elapsed >= 1000) {
      val stats = mapOf(
        "fps" to statsFrames * 1000.0 / elapsed,
        "avgRenderMs" to statsRenderMs.toDouble() / statsFrames,
      )
      statsWindowStart = now
      statsFrames = 0
      statsRenderMs = 0
      post { onRenderStats(stats) }
    }
  }
}
