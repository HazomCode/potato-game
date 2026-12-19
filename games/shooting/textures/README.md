# خامات BLACKLINE

[معاينة الخامات وتنزيل الصور](https://eya805.github.io/potato-game/games/shooting/textures/) · [المجسّمات المجهّزة بصيغة GLB](https://eya805.github.io/potato-game/games/shooting/armory.html)

## الاستخدام في Three.js

لو هتستخدم واحد من المجسّمات السبعة، افتحه مباشرة عن طريق `GLTFLoader`. الخامات مدمجة في الملف. احتفظ بألوان الرؤوس لأنها بتحدد تدرّج اللون والظلال على كل جزء.

لو عايز تركّب خامة على مجسّم تاني، انسخ `materials.js` ومجلد `materials` جنب بعض. المجسّم يحتاج UV والمشهد يحتاج إضاءة. تقدر تشغّل المثال ده من مجلد `js` بتاع اللعبة.

```js
import { THREE } from './assets.js';
import { createSurface, disposeSurface } from '../textures/materials.js';

const wood = await createSurface(THREE, 'walnut', {
  repeat: [2, 2],
  normalStrength: 0.8
});
const crate = new THREE.Mesh(new THREE.BoxGeometry(), wood);
scene.add(crate);

// بعد إزالة كل المجسّمات اللي بتستخدم الخامة
// disposeSurface(wood);
```

لو المجسّم مستورد عن طريق `GLTFLoader` مرّر `gltf: true` ضمن الخيارات. لو محتاج تعيد تطبيق الخامات المدمجة من ملفات منفصلة، استخدم `await createAtlas(THREE, 'ak')` مع مجلد `atlases`. المعرّفات المتاحة هي `operator` و`m4` و`ak` و`tt` و`drum` و`smoke` و`frag`.

## الملفات

| المجلد | المحتوى |
| --- | --- |
| materials | ٦ خامات قابلة للتكرار، كل صورة PNG بدقة 1024 × 1024 |
| atlases | خرائط مطابقة للصور المدمجة في ملفات GLB، مع نسختين للكتابة على القنابل |
| runtime | ٣ صور مضغوطة تستخدمها اللعبة للبيئة والقفازات والأسلحة المصممة بالكود |
| example | معاينة تفاعلية مع صور ثابتة للمتصفحات من غير WebGL 2 |

خريطة `basecolor` تستخدم sRGB. خرائط `normal-gl` و`orm` بيانات خطية. القناة الحمراء في ORM للظلال المحيطية والخضراء للخشونة والزرقاء للمعدنية. تقدر تنزّل كل قناة لوحدها من المعرض.

في صور التشغيل، الصف الأول فيه `gunmetal` و`walnut` و`olive-paint`، والتاني فيه `desert-fabric` و`rubber` و`concrete`. كل خامة 512 × 512. الكود في `../js/surfaces.js` بيفصل الخامات مرة واحدة ويشاركها بين الخرائط. لو فشل التحميل، تفضل خامات اللعبة المولّدة بالكود شغّالة.
