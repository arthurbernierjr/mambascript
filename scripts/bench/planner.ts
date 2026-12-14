// Course planner. Fold a learner's attempts into mastery records, then
// allocate eligible lessons within a time budget and explain blocked work.
interface Lesson {
  code: string;
  minutes: number;
  threshold: number;
  prerequisites: string[];
}

interface AttemptLog {
  code: string;
  score: number;
  minutes: number;
}

interface Progress {
  code: string;
  best: number;
  studied: number;
  passed: boolean;
}

interface Blocker {
  code: string;
  needs: string[];
}

interface Plan {
  completed: string[];
  schedule: string[];
  postponed: string[];
  blocked: Blocker[];
  studied: number;
  unused: number;
}

// Function · progressFor
// Ignore invalid scores, count valid study minutes, and keep the best result.
// Example    Passing once preserves credit after a lower-scoring retake.
const progressFor = (lesson: Lesson, logs: AttemptLog[]): Progress => {
  let best: number = 0;
  let studied: number = 0;
  for (const entry of logs) {
    if (entry.code === lesson.code && entry.score >= 0 && entry.score <= 100 && entry.minutes > 0) {
      studied += entry.minutes;
      if (entry.score > best) {
        best = entry.score;
      }
    }
  }
  let passed: boolean = best >= lesson.threshold;
  return {code: lesson.code, best, studied, passed};
};

// Function · earned
// Resolve a prerequisite against confirmed credit. Unknown codes stay locked.
// Example    earned results, 'loops' checks a passing attempt.
const earned = (results: Progress[], code: string): boolean => {
  for (const item of results) {
    if (item.code === code) {
      return item.passed;
    }
  }
  return false;
};

// Function · gaps
// Report all outstanding prerequisites in declared order.
// Example    A lesson requiring both models and views may lack just views.
const gaps = (lesson: Lesson, results: Progress[]): string[] => {
  let needs: string[] = [];
  for (const code of lesson.prerequisites) {
    if (!earned(results, code)) {
      needs.push(code);
    }
  }
  return needs;
};

// Function · retry
// Give learners a chance to finish previously started lessons first.
// Example    retry results, 'views' checks for earlier study time.
const retry = (results: Progress[], code: string): boolean => {
  for (const item of results) {
    if (item.code === code && item.studied > 0) {
      return true;
    }
  }
  return false;
};

// Function · planStudy
// Use two passes over eligible lessons. A lesson scheduled for today cannot
// unlock its dependents until the learner actually earns credit.
// Example    planStudy lessons, logs, 50 fits a retry and one new topic.
const planStudy = (lessons: Lesson[], logs: AttemptLog[], budget: number): Plan => {
  let results: Progress[] = [];
  let completed: string[] = [];
  let schedule: string[] = [];
  let postponed: string[] = [];
  let blocked: Blocker[] = [];
  let eligible: Lesson[] = [];
  let studied: number = 0;
  let unused: number = budget;
  for (const lesson of lessons) {
    let progress: Progress = progressFor(lesson, logs);
    studied += progress.studied;
    results.push(progress);
    if (progress.passed) {
      completed.push(lesson.code);
    }
  }
  for (const lesson of lessons) {
    if (!earned(results, lesson.code)) {
      let needs: string[] = gaps(lesson, results);
      if (needs.length > 0) {
        blocked.push({code: lesson.code, needs});
      } else {
        eligible.push(lesson);
      }
    }
  }
  for (const reviewing of [true, false]) {
    for (const lesson of eligible) {
      let revisiting: boolean = retry(results, lesson.code);
      if (revisiting === reviewing) {
        if (lesson.minutes <= unused) {
          schedule.push(lesson.code);
          unused -= lesson.minutes;
        } else {
          postponed.push(lesson.code);
        }
      }
    }
  }
  return {completed, schedule, postponed, blocked, studied, unused};
};
const lessons: Lesson[] = [
  {code: 'types', minutes: 15, threshold: 70, prerequisites: []},
  {code: 'routing', minutes: 30, threshold: 80, prerequisites: ['types']},
  {code: 'views', minutes: 35, threshold: 75, prerequisites: ['types']},
  {code: 'data', minutes: 15, threshold: 70, prerequisites: ['types']},
  {code: 'app', minutes: 55, threshold: 90, prerequisites: ['views', 'data', 'types']},
];
const logs: AttemptLog[] = [
  {code: 'types', score: 90, minutes: 12},
  {code: 'types', score: 50, minutes: 5},
  {code: 'views', score: 60, minutes: 24},
  {code: 'data', score: 110, minutes: 10},
];
const report: Plan = planStudy(lessons, logs, 50);
declare function present(value: unknown): void;
present(report);
