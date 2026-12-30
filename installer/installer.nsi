Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "x64.nsh"
!include "${MANIFEST}"

!define PRODUCT "Driftwood Days"
!define DESKTOP_KEY "Control Panel\Desktop"
!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\DriftwoodDays"
!define SAVER_VALUE "SCRNSAVE.EXE"
!define EXE "Driftwood Days.scr"
!define UNINSTALLER "Uninstall Driftwood Days.exe"

Name "${PRODUCT} ${VERSION}"
OutFile "${INSTALLER}"
InstallDir "$LOCALAPPDATA\Programs\Driftwood Days"
RequestExecutionLevel user
SetCompressor /SOLID zlib
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${PRODUCT}"
VIAddVersionKey "FileDescription" "${PRODUCT} Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Copyright ${U+00A9} 2026 mario0318"
VIAddVersionKey "CompanyName" "${PRODUCT}"

!define MUI_WELCOMEPAGE_TEXT "This installs Driftwood Days for your Windows account and selects it as your screen saver. Setup uses your current wait time, or five minutes if no wait time is configured.$\r$\n$\r$\nUninstall restores the previous selection if Driftwood Days is still selected."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK|MB_ICONSTOP "This installer requires 64-bit Windows." /SD IDOK
    SetErrorLevel 1
    Abort
  ${EndIf}
  SetRegView 64
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\Driftwood Days"
FunctionEnd

; Save presence separately so uninstall can distinguish absent values from empty strings.
!macro BackupDesktopValue NAME
  ClearErrors
  ReadRegStr $0 HKCU "${DESKTOP_KEY}" "${NAME}"
  ${If} ${Errors}
    WriteRegDWORD HKCU "${UNINSTALL_KEY}" "Had ${NAME}" 0
  ${Else}
    WriteRegDWORD HKCU "${UNINSTALL_KEY}" "Had ${NAME}" 1
    WriteRegStr HKCU "${UNINSTALL_KEY}" "Previous ${NAME}" "$0"
  ${EndIf}
!macroend

!macro RestoreDesktopValue NAME
  ReadRegDWORD $0 HKCU "${UNINSTALL_KEY}" "Had ${NAME}"
  ${If} $0 == 1
    ReadRegStr $0 HKCU "${UNINSTALL_KEY}" "Previous ${NAME}"
    WriteRegStr HKCU "${DESKTOP_KEY}" "${NAME}" "$0"
  ${Else}
    DeleteRegValue HKCU "${DESKTOP_KEY}" "${NAME}"
  ${EndIf}
!macroend

Section "Install"
  !insertmacro InstallPayload
  WriteUninstaller "$INSTDIR\${UNINSTALLER}"
  ReadRegDWORD $1 HKCU "${UNINSTALL_KEY}" "Has selection backup"
  ${If} $1 != 1
    !insertmacro BackupDesktopValue "${SAVER_VALUE}"
    !insertmacro BackupDesktopValue "ScreenSaveActive"
    !insertmacro BackupDesktopValue "ScreenSaveTimeOut"
    System::Call 'user32::SystemParametersInfoW(i 0x10, i 0, *i .r2, i 0) i.r3'
    WriteRegDWORD HKCU "${UNINSTALL_KEY}" "Previous effective active" $2
    System::Call 'user32::SystemParametersInfoW(i 0x0E, i 0, *i .r2, i 0) i.r3'
    WriteRegDWORD HKCU "${UNINSTALL_KEY}" "Previous effective timeout" $2
    WriteRegDWORD HKCU "${UNINSTALL_KEY}" "Has selection backup" 1
    ${If} $2 == 0
      WriteRegDWORD HKCU "${UNINSTALL_KEY}" "Set default timeout" 1
      WriteRegStr HKCU "${DESKTOP_KEY}" "ScreenSaveTimeOut" "300"
      System::Call 'user32::SystemParametersInfoW(i 0x0F, i 300, p 0, i 0) i.r3'
    ${EndIf}
    WriteRegStr HKCU "${DESKTOP_KEY}" "${SAVER_VALUE}" "$INSTDIR\${EXE}"
    WriteRegStr HKCU "${DESKTOP_KEY}" "ScreenSaveActive" "1"
    System::Call 'user32::SystemParametersInfoW(i 0x11, i 1, p 0, i 0) i.r3'
  ${EndIf}
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayName" "${PRODUCT}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '$\"$INSTDIR\${UNINSTALLER}$\"'
  WriteRegStr HKCU "${UNINSTALL_KEY}" "QuietUninstallString" '$\"$INSTDIR\${UNINSTALLER}$\" /S'
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoRepair" 1
SectionEnd

Function un.onInit
  SetRegView 64
FunctionEnd

Var RemoveFailed

Function un.RemovePayloadFile
  Exch $0
  Push $1
  StrCpy $1 0
  ${DoWhile} ${FileExists} "$0"
    Delete "$0"
    ${IfNot} ${FileExists} "$0"
      ${ExitDo}
    ${EndIf}
    IntOp $1 $1 + 1
    ${If} $1 >= 24
      StrCpy $RemoveFailed 1
      ${ExitDo}
    ${EndIf}
    Sleep 500
  ${Loop}
  Pop $1
  Pop $0
FunctionEnd

Section "Uninstall"
  SetOutPath "$TEMP"
  ReadRegStr $1 HKCU "${DESKTOP_KEY}" "${SAVER_VALUE}"
  ReadRegDWORD $2 HKCU "${UNINSTALL_KEY}" "Has selection backup"
  ${If} $1 == "$INSTDIR\${EXE}"
  ${AndIf} $2 == 1
    !insertmacro RestoreDesktopValue "${SAVER_VALUE}"
    ReadRegStr $1 HKCU "${DESKTOP_KEY}" "ScreenSaveActive"
    ${If} $1 == "1"
      ReadRegDWORD $2 HKCU "${UNINSTALL_KEY}" "Previous effective active"
      System::Call 'user32::SystemParametersInfoW(i 0x11, i r2, p 0, i 0) i.r3'
      !insertmacro RestoreDesktopValue "ScreenSaveActive"
    ${EndIf}
    ReadRegDWORD $2 HKCU "${UNINSTALL_KEY}" "Set default timeout"
    ReadRegStr $1 HKCU "${DESKTOP_KEY}" "ScreenSaveTimeOut"
    ${If} $2 == 1
    ${AndIf} $1 == "300"
      ReadRegDWORD $2 HKCU "${UNINSTALL_KEY}" "Previous effective timeout"
      System::Call 'user32::SystemParametersInfoW(i 0x0F, i r2, p 0, i 0) i.r3'
      !insertmacro RestoreDesktopValue "ScreenSaveTimeOut"
    ${EndIf}
  ${EndIf}
  StrCpy $RemoveFailed 0
  !insertmacro RemovePayload
  ${If} $RemoveFailed == 1
    MessageBox MB_OK|MB_ICONEXCLAMATION "Close Driftwood Days and Screen Saver Settings, then run uninstall again." /SD IDOK
    SetErrorLevel 1
    Abort
  ${EndIf}
  Delete "$INSTDIR\${UNINSTALLER}"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${UNINSTALL_KEY}"
SectionEnd
