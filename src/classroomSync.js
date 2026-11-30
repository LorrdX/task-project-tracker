const SCOPES = [
  "https://www.googleapis.com/auth/classroom.courses.readonly",
  "https://www.googleapis.com/auth/classroom.coursework.me.readonly",
].join(" ");

function getFallbackDeadline(daysAhead = 7) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fetchClassroomTasks() {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) {
    return Promise.reject(new Error("VITE_GOOGLE_CLIENT_ID belum diisi di file .env"));
  }
  if (!window.google?.accounts?.oauth2) {
    return Promise.reject(new Error("Script Google Identity belum termuat. Coba refresh halaman."));
  }

  return new Promise((resolve, reject) => {
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPES,
      callback: async (tokenResponse) => {
        if (tokenResponse.error) {
          reject(new Error(tokenResponse.error));
          return;
        }
        try {
          const tasks = await pullAllAssignments(tokenResponse.access_token);
          resolve(tasks);
        } catch (err) {
          reject(err);
        }
      },
    });

    tokenClient.requestAccessToken({ prompt: "" });
  });
}

async function pullAllAssignments(accessToken) {
  const headers = { Authorization: `Bearer ${accessToken}` };

  const coursesRes = await fetch(
    "https://classroom.googleapis.com/v1/courses?courseStates=ACTIVE",
    { headers }
  );
  if (!coursesRes.ok) throw new Error("Gagal mengambil daftar kelas Classroom.");
  const { courses = [] } = await coursesRes.json();

  const importedTasks = [];
  const now = Date.now();
  const FOUR_MONTHS_MS = 120 * 24 * 60 * 60 * 1000; // Batas 1 semester
  const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;

  for (const course of courses) {
    const [workRes, subRes] = await Promise.all([
      fetch(`https://classroom.googleapis.com/v1/courses/${course.id}/courseWork`, { headers }),
      fetch(
        `https://classroom.googleapis.com/v1/courses/${course.id}/courseWork/-/studentSubmissions?userId=me`,
        { headers }
      ),
    ]);

    if (!workRes.ok) continue;
    const { courseWork = [] } = await workRes.json();
    const { studentSubmissions = [] } = subRes.ok ? await subRes.json() : {};

    const submissionMap = new Map(
      studentSubmissions.map((s) => [s.courseWorkId, s.state])
    );

    const courseTag = course.name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .join("-");

    for (const work of courseWork) {
      const subState = submissionMap.get(work.id);

      // 1. Lewati tugas yang sudah dikumpulkan atau dinilai
      if (subState === "TURNED_IN" || subState === "RETURNED") continue;

      // 2. Lewati tugas lampau dari semester sebelumnya (> 120 hari lalu)
      const createdTime = work.creationTime ? new Date(work.creationTime).getTime() : now;
      if (now - createdTime > FOUR_MONTHS_MS) continue;

      let deadline = "";
      const hasDueDate = Boolean(work.dueDate);
      if (hasDueDate) {
        const dueObj = new Date(work.dueDate.year, work.dueDate.month - 1, work.dueDate.day);
        // 3. Lewati tugas yang deadline-nya sudah lewat lebih dari 2 minggu
        if (now - dueObj.getTime() > TWO_WEEKS_MS) continue;

        const y = work.dueDate.year;
        const m = String(work.dueDate.month).padStart(2, "0");
        const d = String(work.dueDate.day).padStart(2, "0");
        deadline = `${y}-${m}-${d}`;
      } else {
        deadline = getFallbackDeadline(7);
      }

      const tags = ["kuliah", "classroom"];
      if (courseTag) tags.push(courseTag);
      if (!hasDueDate) tags.push("tanpa-deadline");

      importedTasks.push({
        id: `gcr_${work.id}`,
        done: false,
        tags,
        title: `${work.title} (${course.name})`,
        category: "kuliah",
        deadline,
        focusMin: 0,
        priority: hasDueDate ? "high" : "medium",
        subtasks: [],
        createdAt: createdTime,
        completedAt: null,
      });
    }
  }

  return importedTasks;
}