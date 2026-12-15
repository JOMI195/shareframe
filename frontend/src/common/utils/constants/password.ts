import * as yup from "yup";

const MIN_LENGTH = 12;
const MAX_LENGTH = 128;

export const PASSWORD_RULES = `${MIN_LENGTH} bis ${MAX_LENGTH} Zeichen, nicht nur Ziffern`;

export const newPasswordSchema = () =>
  yup
    .string()
    .required("Dieses Feld wird benötigt")
    .min(MIN_LENGTH, `Dein Passwort muss mindestens ${MIN_LENGTH} Zeichen enthalten`)
    .max(MAX_LENGTH, `Dein Passwort darf maximal ${MAX_LENGTH} Zeichen enthalten`);
