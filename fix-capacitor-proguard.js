import fs from 'fs';
import path from 'path';

const files = [
  'node_modules/@capacitor/app/android/build.gradle',
  'node_modules/@capacitor/browser/android/build.gradle'
];

files.forEach(f => {
  const p = path.resolve(f);
  if (fs.existsSync(p)) {
    let content = fs.readFileSync(p, 'utf8');
    if (content.includes('proguard-android.txt')) {
      content = content.replace(/proguard-android\.txt/g, 'proguard-android-optimize.txt');
      fs.writeFileSync(p, content);
      console.log(`Fixed ${f}`);
    }
  }
});
