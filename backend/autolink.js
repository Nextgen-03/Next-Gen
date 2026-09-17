import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  connectionString: 'postgresql://postgres:gani%402021@localhost:5432/NextGen'
});

const autoLinkCurriculumAssets = async () => {
  try {
    console.log("🔄 Running Curriculum Asset Auto-Linker...");
    const materials = await pool.query("SELECT id, title, module_id FROM course_materials WHERE live_class_id IS NULL");
    const assessments = await pool.query("SELECT id, title, module_id FROM assessments WHERE live_class_id IS NULL");
    const codingPractices = await pool.query("SELECT id, title, module_id FROM coding_practices WHERE live_class_id IS NULL");
    const liveClassesRes = await pool.query("SELECT id, title, module_id FROM live_classes ORDER BY id ASC");
    const liveClasses = liveClassesRes.rows;

    const cleanTitle = (str) => {
      if (!str) return '';
      return str.toLowerCase()
        .replace(/\|?\s*cheat\s*sheet/gi, '')
        .replace(/\|?\s*assessment/gi, '')
        .replace(/\|?\s*quiz/gi, '')
        .replace(/\|?\s*coding\s*practice/gi, '')
        .replace(/\|?\s*practice/gi, '')
        .trim();
    };

    // Auto-link materials
    for (const mat of materials.rows) {
      const targetClasses = liveClasses.filter(c => c.module_id === mat.module_id);
      if (targetClasses.length > 0) {
        const cleanedMatTitle = cleanTitle(mat.title);
        let bestMatch = targetClasses.find(c => {
          const cClean = cleanTitle(c.title);
          return cClean && (cClean === cleanedMatTitle || cleanedMatTitle.includes(cClean) || cClean.includes(cleanedMatTitle));
        });
        if (!bestMatch) bestMatch = targetClasses[0];
        if (bestMatch) {
          await pool.query("UPDATE course_materials SET live_class_id = $1 WHERE id = $2", [bestMatch.id, mat.id]);
          console.log(`✅ Linked Material #${mat.id} ("${mat.title}") -> Live Class #${bestMatch.id}`);
        }
      }
    }

    // Auto-link assessments
    for (const ass of assessments.rows) {
      const targetClasses = liveClasses.filter(c => c.module_id === ass.module_id);
      if (targetClasses.length > 0) {
        const cleanedAssTitle = cleanTitle(ass.title);
        let bestMatch = targetClasses.find(c => {
          const cClean = cleanTitle(c.title);
          return cClean && (cClean === cleanedAssTitle || cleanedAssTitle.includes(cClean) || cClean.includes(cleanedAssTitle));
        });
        if (!bestMatch) bestMatch = targetClasses[0];
        if (bestMatch) {
          await pool.query("UPDATE assessments SET live_class_id = $1 WHERE id = $2", [bestMatch.id, ass.id]);
          console.log(`✅ Linked Assessment #${ass.id} ("${ass.title}") -> Live Class #${bestMatch.id}`);
        }
      }
    }

    // Auto-link coding practices
    for (const cp of codingPractices.rows) {
      const targetClasses = liveClasses.filter(c => c.module_id === cp.module_id);
      if (targetClasses.length > 0) {
        const cleanedCpTitle = cleanTitle(cp.title);
        let bestMatch = targetClasses.find(c => {
          const cClean = cleanTitle(c.title);
          return cClean && (cClean === cleanedCpTitle || cleanedCpTitle.includes(cClean) || cClean.includes(cleanedCpTitle));
        });
        if (!bestMatch) bestMatch = targetClasses[0];
        if (bestMatch) {
          await pool.query("UPDATE coding_practices SET live_class_id = $1 WHERE id = $2", [bestMatch.id, cp.id]);
          console.log(`✅ Linked Coding Practice #${cp.id} ("${cp.title}") -> Live Class #${bestMatch.id}`);
        }
      }
    }

    console.log("🎉 All assets auto-linked successfully!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Auto-Linker error:", err);
    process.exit(1);
  }
};

autoLinkCurriculumAssets();
