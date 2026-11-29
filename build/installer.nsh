; The "Take One Teleprompter" shortcuts (R52). They start Take One as just the teleprompter, so the
; camera and mic stay free for other apps. electron-builder runs these macros after installing
; (once the old version is removed) and while uninstalling.

!define PROMPTER_LINK "Take One Teleprompter.lnk"
!define PROMPTER_DESCRIPTION "Take One's teleprompter on its own"

!macro addPrompterLink folder
  CreateShortCut "${folder}\${PROMPTER_LINK}" "$appExe" "--teleprompter" "$appExe" 0 "" "" "${PROMPTER_DESCRIPTION}"
  ClearErrors
  WinShell::SetLnkAUMI "${folder}\${PROMPTER_LINK}" "${APP_ID}"
!macroend

!macro removePrompterLink folder
  WinShell::UninstShortcut "${folder}\${PROMPTER_LINK}"
  Delete "${folder}\${PROMPTER_LINK}"
!macroend

!macro customInstall
  !insertmacro addPrompterLink "$DESKTOP"
  !insertmacro addPrompterLink "$SMPROGRAMS"
!macroend

!macro customUnInstall
  !insertmacro removePrompterLink "$DESKTOP"
  !insertmacro removePrompterLink "$SMPROGRAMS"
!macroend
