// A reading path for each experiment. Keys match figure ids without "v-".
(() => {
const paths = {
  page:'M5 2h10l4 4v16H5z M14 2v6h5 M9 12h6m-6 4h4',
  rows:'M3 3h18v4H3z M3 10h18v4H3z M3 17h18v4H3z',
  fork:'M4 4v5q0 3 4 3h12m-4-4 4 4-4 4 M4 9v11m-3-3 3 3 3-3',
  check:'M21 12a9 9 0 1 1-9-9 M8 11l4 4L21 5',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 6v6l4 2',
  lens:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  db:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12a9 3 0 0 0 18 0V6 M3 12a9 3 0 0 0 18 0',
  bars:'M4 19V9h3v10z M11 19V4h3v15z M18 19v-6h3v6z',
  code:'M7 7l-5 5 5 5m10-10 5 5-5 5 M14 4l-4 16',
  loop:'M4 11a8 8 0 1 1 2 7 M4 5v6h6',
  stop:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M6 6l12 12',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  filter:'M2 4h20l-8 9v6l-4 2v-8z',
  pair:'M3 3h13v13H3z M8 16v5h13V8h-5',
  send:'M2 10l20-8-8 20-3-9z M11 13L22 2'
};
const guides = {
  switch:'page Loan details|rows Test in order|check First match wins',
  eq:'pair Two objects|lens Compare values|check Compare identity too',
  spread:'rows Source items|pair Copy elements|grid New array',
  pipe:'filter Keep large loans|code Select IDs|stop Stop after two',
  enum:'code Define query|loop Enumerate again|bars Count executions',
  iq:'db 48,000 loans|filter Where is the filter?|bars Count rows sent',
  sm:'rows Loans|grid Applicant lists|rows One flat list',
  first:'rows Loan IDs|lens Find 1042|bars Count checks',
  chunk:'rows Eleven items|grid Group by size|lens Inspect last batch',
  nest:'rows Choose loan count|loop Match applicants|bars Compare work',
  tl:'fork Start tasks|clock Look for overlap|bars Compare total time',
  deadlock:'stop Thread blocks|clock Task needs thread|loop Both keep waiting',
  di:'send Send requests|pair Resolve services|lens Same ID means reuse',
  'ta-reg':'rows Register sources|code Resolve service|lens Check which won',
  sock:'send 24 requests|loop Reuse connections?|bars Count sockets',
  'vl-rules':'page Edit application|filter Apply rules|lens Inspect failures',
  float:'page Pick amount|loop Add repeatedly|lens Compare totals',
  round:'page Decimal input|fork Pick tie rule|lens Check last digit',
  tz:'page Local birthday|clock Convert to UTC|lens Check calendar day',
  'tx-concat':'rows Loan references|loop Append text|bars Track bytes copied',
  inj:'page User input|fork Text or parameter?|db Inspect SQL',
  plan:'rows Six surnames|lens Compare types|db Count cached plans',
  'da-iso':'db A edits a row|lens B tries to read|clock Wait or see a value?',
  'da-rv':'pair Same initial version|page First edit saves|lens Check second write',
  span:'page Date text|filter Isolate year|bars Compare allocations',
  generator:'code Compile|clock First request|lens Where is work done?',
  'gn-cost':'code Choose access path|loop A million reads|bars Compare cost',
  'cc-race':'pair Two threads|loop Read, add, write|lens Did all four count?',
  ch:'send Producer|grid Five buffer slots|clock Consumer sets pace',
  'io-mem':'page Input file|rows Read in batches?|bars Find peak memory',
  ef:'db Six loans|code Update rates|bars Count SQL calls',
  split:'db One loan|fork Load related data|bars Count result rows',
  retry:'stop Six failures|clock Space out retries|lens Look for bursts',
  br:'send Make calls|stop Circuit opens|clock Watch for a probe',
  tree:'page Pick a file|lens Locate its folder|rows See affected projects',
  'ex-stack':'rows Call stack|fork Rethrow|lens Find original frame',
  'gc-gens':'grid Allocate objects|filter Collect garbage|rows Follow survivors',
  'gc-leak':'page Close page|lens Still subscribed?|bars Count retained pages',
  'ts-theory':'rows Test cases|code Compute fee|check Compare expected fee',
  'mq-outbox':'db Approve loan|stop Simulate crash|lens Can the event recover?',
  'mw-order':'rows Order middleware|send Send request|lens Trace response',
  'ca-stampede':'clock Key expires|send 50 requests|db Count database hits',
  'cf-layers':'rows Read layers|filter Find matching keys|check Last value wins',
  'ff-rollout':'grid Users|filter Apply rollout|bars Count enabled users',
  'ob-trace':'send Submit loan|rows Follow nested spans|clock Locate slow work',
  'ob-sample':'grid 1,000 requests|filter Sample traces|lens Find missed failures',
  'sc-csrf':'send Forged request|lens Check defenses|fork Accepted or blocked?',
  'ap-page':'rows First four items|page Data changes|lens Check next page',
  'ac-diff':'page Original contract|code Change API|lens Check existing clients',
  'bj-crash':'rows Six jobs|stop Restart during job 4|loop See what resumes',
  'mg-map':'grid Legacy parts|lens Check dependencies|fork Choose destinations',
  'sz-bind':'page JSON payload|code Apply options|lens Inspect bound values',
  'rx-bt':'page Near match|loop Try alternatives|bars Count regex steps',
  'wf-life':'send Page request|rows Follow lifecycle|bars Check grid work',
  'ci-rcw':'send 60 requests|grid Three objects each|bars Track live objects',
  term:'code Pick command|clock Watch output|lens Read the result',
  watch:'grid Same objects|code Toggle attribute|lens Compare summaries',
  'az-ladder':'code Same method|filter Pick rule set|lens Compare diagnostics'
};
for (const figure of document.querySelectorAll('figure.viz')) {
  const guide = guides[figure.id.slice(2)];
  if (!guide) continue;
  const list = document.createElement('ol');
  list.className = 'reading-path';
  list.setAttribute('aria-label','How to read this model');
  for (const step of guide.split('|')) {
    const [icon, ...words] = step.split(' ');
    const item = document.createElement('li');
    item.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[icon]}"/></svg><span>${words.join(' ')}</span>`;
    list.append(item);
  }
  figure.querySelector('.viz-bar').after(list);
}
})();
