; Extra shortcuts. electron-builder runs these macros after installing (once the old version is
; removed) and while uninstalling.
; - "Take One Teleprompter" (R52) starts Take One as just the teleprompter, so the camera and mic
;   stay free for other apps.
; - "Take One Clean-up" (R59) starts just the clean-up window. Files dropped on it, or sent to it
;   with right-click → Send to, are added after the flag.

!define PROMPTER_LINK "Take One Teleprompter.lnk"
!define PROMPTER_DESCRIPTION "Take One's teleprompter on its own"
!define CLEANUP_LINK "Take One Clean-up.lnk"
!define CLEANUP_DESCRIPTION "Clean up the sound of a video or sound file"

!macro addLink folder link flag description
  CreateShortCut "${folder}\${link}" "$appExe" "${flag}" "$appExe" 0 "" "" "${description}"
  ClearErrors
  WinShell::SetLnkAUMI "${folder}\${link}" "${APP_ID}"
!macroend

!macro removeLink folder link
  WinShell::UninstShortcut "${folder}\${link}"
  Delete "${folder}\${link}"
!macroend

!macro customInstall
  !insertmacro addLink "$DESKTOP" "${PROMPTER_LINK}" "--teleprompter" "${PROMPTER_DESCRIPTION}"
  !insertmacro addLink "$SMPROGRAMS" "${PROMPTER_LINK}" "--teleprompter" "${PROMPTER_DESCRIPTION}"
  !insertmacro addLink "$DESKTOP" "${CLEANUP_LINK}" "--clean-up" "${CLEANUP_DESCRIPTION}"
  !insertmacro addLink "$SMPROGRAMS" "${CLEANUP_LINK}" "--clean-up" "${CLEANUP_DESCRIPTION}"
  !insertmacro addLink "$SENDTO" "${CLEANUP_LINK}" "--clean-up" "${CLEANUP_DESCRIPTION}"
!macroend

!macro customUnInstall
  !insertmacro removeLink "$DESKTOP" "${PROMPTER_LINK}"
  !insertmacro removeLink "$SMPROGRAMS" "${PROMPTER_LINK}"
  !insertmacro removeLink "$DESKTOP" "${CLEANUP_LINK}"
  !insertmacro removeLink "$SMPROGRAMS" "${CLEANUP_LINK}"
  !insertmacro removeLink "$SENDTO" "${CLEANUP_LINK}"
!macroend
