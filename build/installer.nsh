; Extra shortcuts. electron-builder runs these macros after installing (once the old version is
; removed) and while uninstalling.
; - "Take One Teleprompter" (R52) starts Take One as just the teleprompter, so the camera and mic
;   stay free for other apps.
; - "Take One Enhance" (R59, R67) starts just the Enhance window. Files dropped on it, or sent to
;   it with right-click → Send to, are added after the flag. Before 0.9.0 it was called "Take One
;   Clean-up"; those old shortcuts are removed so there's only one.

!define PROMPTER_LINK "Take One Teleprompter.lnk"
!define PROMPTER_DESCRIPTION "Take One's teleprompter on its own"
!define ENHANCE_LINK "Take One Enhance.lnk"
!define ENHANCE_DESCRIPTION "Make a video or sound file sound like a good microphone"
!define OLD_CLEANUP_LINK "Take One Clean-up.lnk"

!macro addLink folder link flag description
  CreateShortCut "${folder}\${link}" "$appExe" "${flag}" "$appExe" 0 "" "" "${description}"
  ClearErrors
  WinShell::SetLnkAUMI "${folder}\${link}" "${APP_ID}"
!macroend

!macro removeLink folder link
  WinShell::UninstShortcut "${folder}\${link}"
  Delete "${folder}\${link}"
!macroend

!macro removeOldLinks
  !insertmacro removeLink "$DESKTOP" "${OLD_CLEANUP_LINK}"
  !insertmacro removeLink "$SMPROGRAMS" "${OLD_CLEANUP_LINK}"
  !insertmacro removeLink "$SENDTO" "${OLD_CLEANUP_LINK}"
!macroend

!macro customInstall
  !insertmacro removeOldLinks
  !insertmacro addLink "$DESKTOP" "${PROMPTER_LINK}" "--teleprompter" "${PROMPTER_DESCRIPTION}"
  !insertmacro addLink "$SMPROGRAMS" "${PROMPTER_LINK}" "--teleprompter" "${PROMPTER_DESCRIPTION}"
  !insertmacro addLink "$DESKTOP" "${ENHANCE_LINK}" "--clean-up" "${ENHANCE_DESCRIPTION}"
  !insertmacro addLink "$SMPROGRAMS" "${ENHANCE_LINK}" "--clean-up" "${ENHANCE_DESCRIPTION}"
  !insertmacro addLink "$SENDTO" "${ENHANCE_LINK}" "--clean-up" "${ENHANCE_DESCRIPTION}"
!macroend

!macro customUnInstall
  !insertmacro removeLink "$DESKTOP" "${PROMPTER_LINK}"
  !insertmacro removeLink "$SMPROGRAMS" "${PROMPTER_LINK}"
  !insertmacro removeLink "$DESKTOP" "${ENHANCE_LINK}"
  !insertmacro removeLink "$SMPROGRAMS" "${ENHANCE_LINK}"
  !insertmacro removeLink "$SENDTO" "${ENHANCE_LINK}"
  !insertmacro removeOldLinks
!macroend
