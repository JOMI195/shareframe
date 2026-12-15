import type { UnknownAction } from "redux";
import { PASSWORD_RULES } from "@/common/utils/constants/password";

const ERROR_MESSAGES: Record<string, string> = {
  serial_required: "Bitte gib die Seriennummer deines Bilderrahmens ein.",
  claim_code_required: "Bitte gib den Code ein, den dein Bilderrahmen anzeigt.",
  frame_unavailable: "Kein Bilderrahmen zeigt diesen Code. Prüfe ihn oder starte den Bilderrahmen neu, um einen neuen zu bekommen.",
  frame_not_found: "Diesen Bilderrahmen gibt es in deinem Konto nicht mehr.",
  receiver_required: "Wähle mindestens einen Empfänger.",
  image_required: "Wähle ein Foto aus.",
  timestamp_invalid: "Der Zeitpunkt ist ungültig.",
  timestamp_past: "Der Zeitpunkt liegt in der Vergangenheit.",
  schedule_too_far: "Der geplante Zeitpunkt liegt zu weit in der Zukunft.",
  expiry_before_schedule: "Die Anzeigedauer muss nach dem geplanten Zeitpunkt enden.",
  image_not_found: "Dieses Foto gibt es nicht mehr.",
  receiver_not_found: "Mit dieser Person bist du nicht mehr befreundet.",
  no_own_frame: "Füge zuerst einen eigenen Bilderrahmen hinzu.",
  friend_code_unknown: "Zu diesem Freundescode haben wir niemanden gefunden. Prüfe den Code.",
  friend_request_self: "Das ist dein eigener Freundescode.",
  friend_request_pending: "Du hast dieser Person schon eine Anfrage geschickt.",
  friendship_exists: "Ihr seid bereits befreundet.",
  friend_request_gone: "Diese Anfrage gibt es nicht mehr. Vielleicht wurde sie schon beantwortet.",
  friendship_not_found: "Diese Freundschaft gibt es nicht mehr.",
  wrong_password: "Das Passwort stimmt nicht.",
  password_invalid: `Dieses Passwort ist zu kurz, zu bekannt oder deinem Namen zu ähnlich. Wähle ein anderes mit ${PASSWORD_RULES}.`,
  password_mismatch: "Die neuen Passwörter stimmen nicht überein.",
  reset_link_invalid: "Der Link ist abgelaufen oder wurde schon benutzt.",
  throttled: "Zu viele Versuche. Bitte warte kurz.",
  no_active_account: "E-Mail-Adresse oder Passwort stimmen nicht. Achte auf Groß- und Kleinschreibung.",
};

export const errorMessageFor = (code: unknown): string | undefined =>
  typeof code === "string" ? ERROR_MESSAGES[code] : undefined;

export const errorCodeOf = (action: UnknownAction): string | undefined => {
  const meta = (action as { meta?: { code?: unknown } }).meta;
  return typeof meta?.code === "string" ? meta.code : undefined;
};

// Backend texts are English, so only a known code replaces the reducer's own text.
export const errorText = (action: UnknownAction, fallback: string): string =>
  errorMessageFor(errorCodeOf(action)) ?? fallback;
