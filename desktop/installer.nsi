; BakedBar for Windows: the installer (420.69.48).
; Compiled with makensis (NSIS 3) from the desktop/ folder after `electron-builder --win dir` has made dist\win-unpacked:
;   makensis -DVERSION=420.69.48 installer.nsi
; A per-user install (no administrator prompt) to %LOCALAPPDATA%\Programs\BakedBar, with Start Menu and optional desktop
; shortcuts and an entry in Settings > Apps. Favorites, History and settings live in %APPDATA%\BakedBar and are kept
; on update; uninstalling asks before deleting them.

Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"

!ifndef VERSION
  !define VERSION "420.69.48"
!endif
!define APPNAME "BakedBar"
!define APPEXE "BakedBar.exe"
!define UNEXE "Uninstall BakedBar.exe"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\BakedBar"

Name "${APPNAME}"
Caption "BakedBar ${VERSION} Setup"
OutFile "dist\BakedBar-Setup-${VERSION}.exe"
InstallDir "$LOCALAPPDATA\Programs\BakedBar"
InstallDirRegKey HKCU "Software\BakedBar" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
ShowInstDetails nevershow
ShowUninstDetails nevershow
BrandingText "BakedBar ${VERSION}"

VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "BakedBar"
VIAddVersionKey "FileDescription" "BakedBar: Build Generator Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "CompanyName" "BakedBar"
VIAddVersionKey "LegalCopyright" "BakedBar"
VIAddVersionKey "LegalTrademarks" "Unofficial fan project, not affiliated with ArenaNet or NCSOFT"

!define MUI_ICON "build\icon.ico"
!define MUI_UNICON "build\icon.ico"
!define MUI_ABORTWARNING
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "build\installer-header.bmp"
!define MUI_HEADERIMAGE_UNBITMAP "build\installer-header.bmp"
!define MUI_WELCOMEFINISHPAGE_BITMAP "build\installer-side.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "build\installer-side.bmp"

!define MUI_WELCOMEPAGE_TITLE "Welcome to BakedBar"
!define MUI_WELCOMEPAGE_TEXT "BakedBar builds a whole Guild Wars party for you: a skill bar for each player and hero, attribute points, gear and a template code you can load in the game.$\r$\n$\r$\nIt runs fully offline, needs no account and keeps everything on this PC. No administrator rights are needed.$\r$\n$\r$\nBakedBar is an unofficial fan project. It is not affiliated with ArenaNet or NCSOFT.$\r$\n$\r$\nClick Next to continue."
!insertmacro MUI_PAGE_WELCOME
!define MUI_COMPONENTSPAGE_NODESC
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "BakedBar is ready"
!define MUI_FINISHPAGE_TEXT "BakedBar ${VERSION} is installed. Open it from the Start Menu$\r$\nany time.$\r$\n$\r$\nTip: Save on a build card puts the template straight into Documents\Guild Wars\Templates\Skills when that folder exists."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APPEXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Open BakedBar now"
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

; An update can't replace BakedBar.exe while it runs: ask to close it first.
!macro WaitForClosed
  ${If} ${FileExists} "$INSTDIR\${APPEXE}"
    retry:
    ClearErrors
    FileOpen $0 "$INSTDIR\${APPEXE}" a
    ${If} ${Errors}
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "BakedBar is open. Close it, then click Retry." IDRETRY retry
      Abort
    ${EndIf}
    FileClose $0
  ${EndIf}
!macroend

Section "BakedBar (required)" SecApp
  SectionIn RO
  !insertmacro WaitForClosed
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  File /r "dist\win-unpacked\*.*"
  WriteUninstaller "$INSTDIR\${UNEXE}"
  CreateShortCut "$SMPROGRAMS\BakedBar.lnk" "$INSTDIR\${APPEXE}" "" "$INSTDIR\${APPEXE}" 0 SW_SHOWNORMAL "" "BakedBar: Build Generator"
  WriteRegStr HKCU "Software\BakedBar" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "BakedBar"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "BakedBar"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\${APPEXE},0"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\${UNEXE}"'
  WriteRegStr HKCU "${UNKEY}" "QuietUninstallString" '"$INSTDIR\${UNEXE}" /S'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  WriteRegDWORD HKCU "${UNKEY}" "EstimatedSize" 300000
SectionEnd

Section "Desktop shortcut" SecDesktop
  CreateShortCut "$DESKTOP\BakedBar.lnk" "$INSTDIR\${APPEXE}" "" "$INSTDIR\${APPEXE}" 0 SW_SHOWNORMAL "" "BakedBar: Build Generator"
SectionEnd

Section "Uninstall"
  !insertmacro WaitForClosed
  Delete "$SMPROGRAMS\BakedBar.lnk"
  Delete "$DESKTOP\BakedBar.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "Software\BakedBar"
  ${IfNot} ${Silent}
    MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Also delete your BakedBar Favorites, History and settings?$\r$\n$\r$\nChoose No to keep them for the next time you install BakedBar." IDNO keep
    RMDir /r "$APPDATA\BakedBar"
    keep:
  ${EndIf}
SectionEnd
