/**
 * Returns a fresh set of sprint starter tasks anchored around today's date
 * so Due Soon, Calendar, and Analytics views are immediately realistic.
 */
function buildStarterTasks(userId) {
  const now = new Date();
  const addDays = (offset) => {
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() + offset);
    return d;
  };

  return [
    {
      taskCode: 'TSK-101',
      title: 'Finalize iOS navigation bar safe-area insets',
      description:
        'Adjust tab bar height and icon weights on notched devices for the v2.4 release candidate.',
      priority: 'High',
      status: 'In Progress',
      dueDate: addDays(1),
      category: 'Mobile App v2.4',
      tags: ['iOS', 'UI'],
      owner: userId,
    },
    {
      taskCode: 'TSK-102',
      title: 'Build interactive task filter pills',
      description:
        'Implement priority filtering and live search state without page reload jank.',
      priority: 'Med',
      status: 'In Progress',
      dueDate: addDays(4),
      category: 'Frontend',
      tags: ['React', 'UX'],
      owner: userId,
    },
    {
      taskCode: 'TSK-104',
      title: 'Audit color contrast tokens for dark surfaces',
      description:
        'Verify WCAG AA 4.5:1 ratios across all badge and secondary text pairs before v2.4 freeze.',
      priority: 'High',
      status: 'To Do',
      dueDate: addDays(2),
      category: 'Design System',
      tags: ['Accessibility', 'Tokens'],
      owner: userId,
    },
    {
      taskCode: 'TSK-105',
      title: 'Draft onboarding empty-state illustrations',
      description:
        'Create three vector spot illustrations matching the botanical pine palette for first-time workspaces.',
      priority: 'Med',
      status: 'To Do',
      dueDate: addDays(5),
      category: 'Design System',
      tags: ['Illustration'],
      owner: userId,
    },
    {
      taskCode: 'TSK-106',
      title: 'Refactor modal keyboard focus trap',
      description:
        'Ensure Escape key and Tab cycling return focus to the triggering card button.',
      priority: 'Low',
      status: 'In Progress',
      dueDate: addDays(7),
      category: 'Accessibility',
      tags: ['A11y', 'Modal'],
      owner: userId,
    },
    {
      taskCode: 'TSK-108',
      title: 'Document spacing scale in Figma library',
      description:
        'Align 4px base rhythm tokens with iOS and Android engineering handoff specs.',
      priority: 'Low',
      status: 'To Do',
      dueDate: addDays(9),
      category: 'Design System',
      tags: ['Docs', 'Figma'],
      owner: userId,
    },
    {
      taskCode: 'TSK-098',
      title: 'Migrate typography scale to Plus Jakarta Sans',
      description:
        'Update headline and body font stacks across web dashboard and marketing landing pages.',
      priority: 'High',
      status: 'Completed',
      dueDate: addDays(-2),
      completedAt: addDays(-2),
      category: 'Design System',
      tags: ['Typography'],
      owner: userId,
    },
    {
      taskCode: 'TSK-099',
      title: 'Configure automated design-checker CI job',
      description:
        'Run contrast and token hygiene checks on every pull request touching UI components.',
      priority: 'Med',
      status: 'Completed',
      dueDate: addDays(-1),
      completedAt: addDays(-1),
      category: 'DevOps',
      tags: ['CI/CD'],
      owner: userId,
    },
  ];
}

module.exports = { buildStarterTasks };
