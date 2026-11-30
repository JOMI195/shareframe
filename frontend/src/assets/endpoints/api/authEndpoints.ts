export const getTokenCreateUrl = () => `auth/jwt/create/`

export const getTokenRefreshUrl = () => `auth/jwt/refresh/`

export const getTokenVerifyUrl = () => `auth/jwt/verify/`

export const getTokenLogoutUrl = () => `auth/jwt/logout/`

export const getCsrfUrl = () => `auth/csrf/`

export const getClearCacheUrl = () => `auth/clear-cache/`

export const getUserListUrl = () => `auth/users/`

export const getUserItemUrl = (userId: number) => `auth/users/${userId}/`

export const getMyUserDataUrl = () => `auth/users/me/`

export const getMyAvatarUrl = () => `accounts/me/avatar/`

export const getUserActivationUrl = () => `auth/users/activation/`

export const getUserActivationResendUrl = () => `auth/users/resend_activation/`

export const getSetPasswordUrl = () => `auth/users/set_password/`

export const getResetPasswordUrl = () => `auth/users/reset_password/`

export const getResetPasswordConfirmUrl = () =>
  `auth/users/reset_password_confirm/`

export const getRequestEmailChangeUrl = () =>
  `auth/users/request_email_change/`

export const getConfirmEmailChangeUrl = () =>
  `auth/users/confirm_email_change/`

export const getSetUsernameUrl = () => `auth/users/set_username/`
