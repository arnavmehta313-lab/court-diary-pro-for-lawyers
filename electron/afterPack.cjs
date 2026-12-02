// electron-builder afterPack hook: embeds the app icon and version details into
// "Court Diary Pro.exe" using resedit (pure JS), so building on Linux needs no Wine.
const fs = require('fs');
const path = require('path');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const ResEdit = await import('resedit');
  const { productFilename } = context.packager.appInfo;
  const exePath = path.join(context.appOutDir, `${productFilename}.exe`);
  const appInfo = context.packager.appInfo;

  const exe = ResEdit.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(exe);

  const iconFile = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(__dirname, '..', 'build', 'icon.ico')));
  const existingIcons = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const iconGroupId = existingIcons.length ? existingIcons[0].id : 1;
  const iconLang = existingIcons.length ? existingIcons[0].lang : 1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
    res.entries, iconGroupId, iconLang, iconFile.icons.map((i) => i.data)
  );

  const versions = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
  const vi = versions[0] || ResEdit.Resource.VersionInfo.createEmpty();
  const [maj, min, patch] = appInfo.version.split('.').map((n) => parseInt(n, 10) || 0);
  vi.setFileVersion(maj, min, patch, 0, 1033);
  vi.setProductVersion(maj, min, patch, 0, 1033);
  vi.setStringValues({ lang: 1033, codepage: 1200 }, {
    FileDescription: appInfo.productName,
    ProductName: appInfo.productName,
    CompanyName: appInfo.companyName || 'Adv. Punit Mehta',
    LegalCopyright: appInfo.copyright,
    InternalName: appInfo.productName,
    OriginalFilename: `${productFilename}.exe`,
    FileVersion: appInfo.version,
    ProductVersion: appInfo.version,
  });
  vi.outputToResourceEntries(res.entries);

  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
  console.log(`  • embedded icon + version info into ${path.basename(exePath)}`);
};
