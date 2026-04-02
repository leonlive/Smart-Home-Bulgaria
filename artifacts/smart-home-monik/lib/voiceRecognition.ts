/**
 * Voice Recognition — Гласово разпознаване
 *
 * Платформи:
 * - Web: Web Speech API (SpeechRecognition) — директно в браузъра
 * - iOS/Android: Expo не поддържа SpeechRecognition нативно в Expo Go.
 *   Използваме системния keyboard с voice dictation (вградено в iOS/Android клавиатура)
 *   или показваме TextInput с микрофон бутон.
 *
 * Важно: За пълно нативно разпознаване е нужен development build с
 * @react-native-voice/voice. В Expo Go работи само Web Speech API.
 */

import { Platform } from "react-native";
import { log } from "./debugLogger";

export interface VoiceResult {
  transcript: string;
  confidence: number;
  isFinal: boolean;
}

export type VoiceCallback = (result: VoiceResult) => void;
export type VoiceErrorCallback = (error: string) => void;

class VoiceRecognitionService {
  private recognition: SpeechRecognition | null = null;
  private isListening: boolean = false;

  isSupported(): boolean {
    if (Platform.OS !== "web") return false;
    const SpeechRec =
      (window as Window & { SpeechRecognition?: typeof SpeechRecognition; webkitSpeechRecognition?: typeof SpeechRecognition }).SpeechRecognition ||
      (window as Window & { webkitSpeechRecognition?: typeof SpeechRecognition }).webkitSpeechRecognition;
    return typeof SpeechRec !== "undefined";
  }

  isActive(): boolean {
    return this.isListening;
  }

  start(
    onResult: VoiceCallback,
    onError: VoiceErrorCallback,
    onEnd?: () => void
  ): boolean {
    if (Platform.OS !== "web") {
      log.warn("Voice", "Гласово разпознаване е налично само в уеб версията. За Android/iOS използвайте клавиатурата с диктовка.");
      onError("Гласовото разпознаване работи в браузъра. На телефон използвайте микрофона на клавиатурата.");
      return false;
    }

    const SpeechRec =
      (window as Window & { SpeechRecognition?: typeof SpeechRecognition; webkitSpeechRecognition?: typeof SpeechRecognition }).SpeechRecognition ||
      (window as Window & { webkitSpeechRecognition?: typeof SpeechRecognition }).webkitSpeechRecognition;

    if (!SpeechRec) {
      log.warn("Voice", "Браузърът не поддържа Web Speech API");
      onError("Браузърът не поддържа гласово разпознаване. Използвайте Chrome или Edge.");
      return false;
    }

    try {
      this.recognition = new SpeechRec();
      this.recognition.lang = "bg-BG";
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 3;

      this.recognition.onstart = () => {
        this.isListening = true;
        log.info("Voice", "Гласовото разпознаване стартира (bg-BG)");
      };

      this.recognition.onresult = (event: SpeechRecognitionEvent) => {
        let finalTranscript = "";
        let interimTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript;
            log.success("Voice", `Разпознат текст: "${result[0].transcript}" (${Math.round(result[0].confidence * 100)}%)`);
          } else {
            interimTranscript += result[0].transcript;
          }
        }

        if (finalTranscript) {
          onResult({
            transcript: finalTranscript,
            confidence: event.results[event.results.length - 1]?.[0]?.confidence ?? 0.8,
            isFinal: true,
          });
        } else if (interimTranscript) {
          onResult({
            transcript: interimTranscript,
            confidence: 0.5,
            isFinal: false,
          });
        }
      };

      this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        this.isListening = false;
        log.error("Voice", `Грешка: ${event.error}`);

        const errors: Record<string, string> = {
          "not-allowed": "Достъпът до микрофона е отказан. Разрешете достъп в настройките на браузъра.",
          "no-speech": "Не беше открита реч. Опитайте отново.",
          "network": "Мрежова грешка при гласово разпознаване.",
          "audio-capture": "Микрофонът не беше намерен.",
          "aborted": "Разпознаването беше прекъснато.",
        };

        onError(errors[event.error] ?? `Грешка: ${event.error}`);
        onEnd?.();
      };

      this.recognition.onend = () => {
        this.isListening = false;
        log.info("Voice", "Гласовото разпознаване приключи");
        onEnd?.();
      };

      this.recognition.start();
      return true;
    } catch (err) {
      log.error("Voice", "Неуспешно стартиране", err);
      onError("Неуспешно стартиране на микрофона.");
      return false;
    }
  }

  stop() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
      log.info("Voice", "Гласовото разпознаване е спряно от потребителя");
    }
  }
}

export const voiceService = new VoiceRecognitionService();
