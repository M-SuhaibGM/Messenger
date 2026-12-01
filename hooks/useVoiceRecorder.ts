"use client"
import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { uploadApi } from '@/lib/api'
import { t } from '@/lib/i18n'
import { MAX_VOICE_SECONDS } from '@/lib/media'

// Opus in WebM (Chrome, Firefox, Edge) is the smallest; Safari only records MP4.
const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']

/**
 * Records the microphone. `start` asks for the microphone and begins; `stop(true)` hands the recording to `onDone`
 * (file + length in seconds), `stop(false)` throws it away. `seconds` is null while not recording.
 */
export default function useVoiceRecorder(onDone: (file: File, seconds: number) => void) {
    const [seconds, setSeconds] = useState<number | null>(null)
    const active = useRef<{ recorder: MediaRecorder; send: boolean } | null>(null)
    const unmounted = useRef(false)
    const done = useRef(onDone)
    done.current = onDone

    const stop = useCallback((send: boolean) => {
        if (!active.current) return
        active.current.send = send
        active.current.recorder.stop()
    }, [])

    const start = useCallback(async () => {
        if (active.current) return
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return void toast.error(t('chat.micUnsupported'))
        uploadApi.prefetchSign('audio') // so the upload can start the moment the recording stops
        let stream: MediaStream
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        } catch {
            return void toast.error(t('chat.micDenied'))
        }
        if (unmounted.current) return stream.getTracks().forEach((track) => track.stop())

        const recorder = new MediaRecorder(stream, { mimeType: TYPES.find((type) => MediaRecorder.isTypeSupported(type)), audioBitsPerSecond: 24_000 })
        const chunks: Blob[] = []
        const startedAt = Date.now()
        const current = { recorder, send: false }
        active.current = current
        const tick = setInterval(() => {
            const elapsed = Math.floor((Date.now() - startedAt) / 1000)
            setSeconds(elapsed)
            if (elapsed >= MAX_VOICE_SECONDS) stop(true)
        }, 250)
        recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
        recorder.onstop = () => {
            clearInterval(tick)
            stream.getTracks().forEach((track) => track.stop()) // releases the microphone
            active.current = null
            setSeconds(null)
            if (!current.send || !chunks.length) return
            const type = recorder.mimeType.split(';')[0] || 'audio/webm'
            done.current(new File(chunks, `voice.${type.split('/')[1]}`, { type }), Math.max(1, Math.round((Date.now() - startedAt) / 1000)))
        }
        recorder.start()
        setSeconds(0)
    }, [stop])

    // Leaving the chat while recording throws the recording away and frees the microphone.
    useEffect(() => {
        unmounted.current = false
        return () => { unmounted.current = true; stop(false) }
    }, [stop])

    return { seconds, start, stop }
}
