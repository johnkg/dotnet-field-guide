// "Code lab" exercises: edit the code until every check passes. Checked by regex in the browser, so checks test the idea, not exact text.
// LABS = [{ id, track ('fix' | 'speed'), sec, lang, title, task, code, must[{re, flags, msg}], mustNot[...], hints[], solution, alts[], why }]
// Keep ids stable: solved labs are stored by id in localStorage dfg.labs.
const LABS = window.LABS = [

  // ---------------------------------------------------------------- fix
  { id: 'parse-amount-culture', track: 'fix', sec: 'money', lang: 'cs',
    title: 'Read an amount from a partner file',
    task: 'The partner file always writes amounts like "1,234.50". On a server set to German or French this throws or reads the wrong number. Make the result the same on every server.',
    code: `// partner file: amounts always look like "1,234.50"
static decimal ReadAmount(string text)
{
    return decimal.Parse(text);
}`,
    must: [
      { re: 'decimal\\.(Try)?Parse\\s*\\(', flags: '', msg: 'Keep reading the text with decimal.Parse (or TryParse).' },
      { re: 'InvariantCulture|InvariantInfo', flags: '', msg: "Parse still uses the server's culture. Tell it which format the file uses." }
    ],
    mustNot: [
      { re: 'Current(UI)?Culture', flags: '', msg: 'The current culture is the problem: it changes from server to server.' },
      { re: 'NumberStyles\\.(Float|Integer|AllowDecimalPoint)\\s*[,)]', flags: '', msg: 'That NumberStyles value rejects the thousands comma in "1,234.50".' }
    ],
    hints: [
      'With no culture argument, Parse reads the text the way the server\'s region setting says. In de-DE the comma is the decimal point.',
      'Pass CultureInfo.InvariantCulture as an extra argument (using System.Globalization).'
    ],
    solution: `// partner file: amounts always look like "1,234.50"
static decimal ReadAmount(string text)
{
    return decimal.Parse(text, CultureInfo.InvariantCulture);
}`,
    alts: [
`static decimal ReadAmount(string text) =>
    decimal.Parse(text, NumberStyles.Number,
        NumberFormatInfo.InvariantInfo);`,
`static decimal ReadAmount(string text)
{
    if (!decimal.TryParse(text, NumberStyles.Number,
            CultureInfo.InvariantCulture, out var amount))
        throw new FormatException($"Bad amount: {text}");
    return amount;
}`
    ],
    why: 'decimal.Parse with no culture uses the server\'s current culture. In de-DE the comma is the decimal point and the dot groups thousands, so "1,234.50" throws there. A file has one fixed format whatever the server, so parse it with InvariantCulture, which always reads "," as the thousands separator and "." as the decimal point.' },

  { id: 'dynamic-sql-exec', track: 'fix', sec: 'sqlsafety', lang: 'sql',
    title: 'Search brokers by the start of their surname',
    task: "A surname like O'Brien breaks this search, and a crafted one can run any SQL the procedure's login is allowed to run. Keep the search working, but stop the value from becoming part of the SQL text.",
    code: `CREATE OR ALTER PROCEDURE dbo.usp_FindBroker
    @Surname nvarchar(50)
AS
BEGIN
    DECLARE @sql nvarchar(max) =
        N'SELECT BrokerId, Surname FROM dbo.Broker'
        + N' WHERE Surname LIKE ''' + @Surname + N'%''';
    EXEC (@sql);
END`,
    must: [
      { re: 'SELECT\\s+BrokerId', flags: 'i', msg: 'Keep the SELECT of BrokerId and Surname.' },
      { re: 'LIKE\\s+@\\w+', flags: 'i', msg: 'LIKE should compare against a parameter, not text glued into the string.' },
      { re: '^(?![\\s\\S]*sp_executesql)[\\s\\S]*$|sp_executesql[^;]*,\\s*N?\'\\s*@\\w+\\s+\\w+', flags: 'i', msg: 'Give sp_executesql a list that declares the parameters.' },
      { re: '@\\w+\\s*=\\s*@Surname\\b|sp_executesql[^;]*,\\s*@Surname\\b|LIKE\\s+@Surname\\b', flags: 'i', msg: 'Pass @Surname in as the value of the parameter.' }
    ],
    mustNot: [
      { re: "'''\\s*\\+", flags: '', msg: 'The surname is still glued into the SQL string with +.' },
      { re: 'EXEC(UTE)?\\s*\\(\\s*@', flags: 'i', msg: 'EXEC (@sql) has no way to pass parameters.' }
    ],
    hints: [
      'EXEC (@sql) runs whatever text the string holds, quotes in the surname included.',
      'Write @s inside the SQL text and run it with EXEC sp_executesql @sql, N\'@s nvarchar(50)\', @s = @Surname. Or ask yourself whether it needs to be dynamic at all.'
    ],
    solution: `CREATE OR ALTER PROCEDURE dbo.usp_FindBroker
    @Surname nvarchar(50)
AS
BEGIN
    DECLARE @sql nvarchar(max) =
        N'SELECT BrokerId, Surname FROM dbo.Broker'
        + N' WHERE Surname LIKE @s + N''%''';
    EXEC sp_executesql @sql,
        N'@s nvarchar(50)', @s = @Surname;
END`,
    alts: [
`CREATE OR ALTER PROCEDURE dbo.usp_FindBroker
    @Surname nvarchar(50)
AS
BEGIN
    SELECT BrokerId, Surname
    FROM dbo.Broker
    WHERE Surname LIKE @Surname + N'%';
END`,
`create or alter procedure dbo.usp_FindBroker
    @Surname nvarchar(50)
as
begin
    exec sys.sp_executesql
        N'select BrokerId, Surname from dbo.Broker
          where Surname like @Surname + N''%''',
        N'@Surname nvarchar(50)',
        @Surname;
end`
    ],
    why: 'EXEC (@sql) runs whatever text the string ends up holding, so a quote in the surname ends the string early and anything after it runs as SQL. With sp_executesql the SQL text stays fixed and @s is a real parameter: the surname is only ever compared, never run. A fixed text also lets SQL Server reuse one plan. If nothing about the query is dynamic, plain SQL with @Surname is simpler still.' },

  { id: 'ignored-clock', track: 'fix', sec: 'plumbing', lang: 'cs',
    title: "Decide whether a request missed the 3 pm UTC cut-off",
    task: 'A test gives this class a clock set to 4 pm UTC and expects true, but the answer depends on when and where the test runs. Make the rule use the time it was given.',
    code: `public class CutoffRule(TimeProvider clock)
{
    // requests at or after 15:00 UTC settle tomorrow
    public bool IsPastCutoff()
    {
        var now = DateTime.Now;
        return now.Hour >= 15;
    }
}`,
    must: [
      { re: '\\(\\s*TimeProvider\\s+\\w+\\s*\\)', flags: '', msg: 'Keep the TimeProvider constructor parameter.' },
      { re: '\\.GetUtcNow\\s*\\(\\s*\\)', flags: '', msg: 'Ask the injected clock for the current UTC time.' },
      { re: '>=\\s*15\\b|>\\s*14\\b|FromHours\\s*\\(\\s*15\\s*\\)|(TimeSpan|TimeOnly)\\s*\\(\\s*15\\b', flags: '', msg: 'Keep the 15:00 rule.' }
    ],
    mustNot: [
      { re: 'DateTime(Offset)?\\.(Utc)?Now\\b', flags: '', msg: 'DateTime.Now and UtcNow read the machine clock, not the injected one.' },
      { re: 'TimeProvider\\.System\\b', flags: '', msg: 'TimeProvider.System is the real clock again. Use the one passed in.' }
    ],
    hints: [
      'The constructor receives a TimeProvider, but nothing ever reads it.',
      'TimeProvider has a GetUtcNow() method that returns a DateTimeOffset, which has an Hour too.'
    ],
    solution: `public class CutoffRule(TimeProvider clock)
{
    // requests at or after 15:00 UTC settle tomorrow
    public bool IsPastCutoff()
    {
        var now = clock.GetUtcNow();
        return now.Hour >= 15;
    }
}`,
    alts: [
`public class CutoffRule(TimeProvider clock)
{
    public bool IsPastCutoff() =>
        clock.GetUtcNow().Hour >= 15;
}`,
`public class CutoffRule
{
    private readonly TimeProvider _time;
    public CutoffRule(TimeProvider time) => _time = time;

    public bool IsPastCutoff()
    {
        DateTimeOffset now = _time.GetUtcNow();
        return now.TimeOfDay >= TimeSpan.FromHours(15);
    }
}`
    ],
    why: "DateTime.Now reads the machine's own clock in its own time zone, so the injected clock is ignored: a test can't choose the time, and a Sydney server answers in Sydney hours, not UTC. clock.GetUtcNow() asks the provider you were given. In production that is TimeProvider.System, the real clock; in a test it is a fake you can set to 2:59 pm or 3:00 pm." },

  { id: 'csv-writer-not-disposed', track: 'fix', sec: 'exports', lang: 'cs',
    title: 'Write the nightly loan export CSV',
    task: 'The export file is often empty or stops part-way, and the next run fails because the file is still in use. Make sure every line reaches the disk and the file is released when the method ends, even if a line throws.',
    code: `static void WriteExport(string path, List<Loan> loans)
{
    var writer = new StreamWriter(path);
    writer.WriteLine("LoanId,Status");
    foreach (var loan in loans)
        writer.WriteLine($"{loan.Id},{loan.Status}");
}`,
    must: [
      { re: 'new\\s+StreamWriter\\s*\\(|File\\.CreateText\\s*\\(', flags: '', msg: 'Keep writing through a StreamWriter.' },
      { re: 'foreach[\\s\\S]*\\.WriteLine\\s*\\(', flags: '', msg: 'Keep writing one line per loan.' },
      { re: '\\busing\\b[^;{]*(StreamWriter|CreateText)|\\busing\\s*\\(\\s*\\w+\\s*\\)|finally\\s*\\{[^}]*\\.(Dispose|Close)\\s*\\(', flags: '', msg: 'The writer is never disposed, so its last buffer is not written and the file stays open.' }
    ],
    mustNot: [],
    hints: [
      'StreamWriter keeps text in memory and writes it to disk in chunks. What pushes out the last chunk and closes the file?',
      'Dispose does both. A using declaration calls it for you, even when an exception is thrown.'
    ],
    solution: `static void WriteExport(string path, List<Loan> loans)
{
    using var writer = new StreamWriter(path);
    writer.WriteLine("LoanId,Status");
    foreach (var loan in loans)
        writer.WriteLine($"{loan.Id},{loan.Status}");
}`,
    alts: [
`static void WriteExport(string path, List<Loan> loans)
{
    using (StreamWriter w = File.CreateText(path))
    {
        w.WriteLine("LoanId,Status");
        foreach (var loan in loans)
            w.WriteLine($"{loan.Id},{loan.Status}");
    }
}`,
`static void WriteExport(string path, List<Loan> loans)
{
    var writer = new StreamWriter(path);
    try
    {
        writer.WriteLine("LoanId,Status");
        foreach (var loan in loans)
            writer.WriteLine($"{loan.Id},{loan.Status}");
    }
    finally { writer.Dispose(); }
}`
    ],
    why: "StreamWriter collects text in a memory buffer and writes it to disk in chunks. Only Flush or Dispose pushes out the last chunk, and only Dispose closes the file. Without them a small export can be 0 bytes on disk, and the file stays locked until the garbage collector gets round to it. using calls Dispose when the method ends, even when an exception is thrown." },

  { id: 'delay-ignores-token', track: 'fix', sec: 'jobs', lang: 'cs',
    title: 'Send payment reminders every five minutes',
    task: "When the app is stopped for a deploy, this BackgroundService keeps the host waiting until the shutdown timeout runs out, and then it is cut off. Make every wait in the loop end as soon as a stop is asked for.",
    code: `protected override async Task ExecuteAsync(
    CancellationToken stoppingToken)
{
    while (!stoppingToken.IsCancellationRequested)
    {
        await SendRemindersAsync();
        await Task.Delay(TimeSpan.FromMinutes(5));
    }
}`,
    must: [
      { re: 'CancellationToken\\s+(\\w+)[\\s\\S]*(Task\\.Delay\\s*\\([^;]*,\\s*\\1\\s*\\)|WaitForNextTickAsync\\s*\\(\\s*\\1\\s*\\))', flags: '', msg: "The five-minute wait doesn't know about the stopping token." },
      { re: 'CancellationToken\\s+(\\w+)[\\s\\S]*SendRemindersAsync\\s*\\([^;]*\\b\\1\\s*\\)', flags: '', msg: "The reminder run can't be cancelled either." },
      { re: '\\bwhile\\s*\\(', flags: '', msg: 'Keep the loop.' },
      { re: 'FromMinutes\\s*\\(\\s*5\\s*\\)|FromSeconds\\s*\\(\\s*300\\s*\\)', flags: '', msg: 'Keep the five-minute interval.' }
    ],
    mustNot: [
      { re: '\\bCancellationToken\\.None\\b|\\bdefault\\s*\\)', flags: '', msg: 'CancellationToken.None (or default) can never be cancelled.' }
    ],
    hints: [
      'The host cancels stoppingToken when it wants to stop. Which awaits in the loop are never told?',
      'Task.Delay and SendRemindersAsync can both take a CancellationToken as their last argument.'
    ],
    solution: `protected override async Task ExecuteAsync(
    CancellationToken stoppingToken)
{
    while (!stoppingToken.IsCancellationRequested)
    {
        await SendRemindersAsync(stoppingToken);
        await Task.Delay(TimeSpan.FromMinutes(5),
            stoppingToken);
    }
}`,
    alts: [
`protected override async Task ExecuteAsync(CancellationToken ct)
{
    using var timer =
        new PeriodicTimer(TimeSpan.FromMinutes(5));
    do
    {
        await SendRemindersAsync(ct);
    }
    while (await timer.WaitForNextTickAsync(ct));
}`
    ],
    why: "Stopping the host cancels stoppingToken, but a Task.Delay or call that was never given the token can't see that, so the loop sits out the full five minutes. The host waits up to its ShutdownTimeout (30 seconds by default) and then stops anyway, possibly in the middle of a send. With the token passed in, the delay ends at once (it throws OperationCanceledException, which the host expects at shutdown) and the send can stop at a safe point." },

  // ---------------------------------------------------------------- speed
  { id: 'n-plus-one-brokers', track: 'speed', sec: 'efcore', lang: 'cs',
    title: "Show each application with its broker's name",
    task: 'This sends one SQL query per application: 2,000 applications means 2,000 round trips. Build the same list with a single query for the brokers.',
    code: `// apps: 2,000 applications already in memory
var result = new List<string>();
foreach (var app in apps)
{
    var broker = db.Brokers
        .Single(b => b.Id == app.BrokerId);
    result.Add($"{app.Id}: {broker.Name}");
}`,
    must: [
      { re: '\\bdb\\.Brokers\\b', flags: '', msg: 'Still read the brokers from db.Brokers.' },
      { re: '\\.Contains\\s*\\(', flags: '', msg: 'Ask the database for just the brokers you need, all in one go.' },
      { re: '\\.To(Dictionary|Lookup)(Async)?\\s*\\(', flags: '', msg: 'Keep the loaded brokers somewhere you can look up by Id.' },
      { re: '\\w+\\.Id\\s*\\}\\s*:\\s*\\{', flags: '', msg: 'Keep building "<app id>: <broker name>" for each application.' }
    ],
    mustNot: [
      { re: 'foreach\\s*\\([^)]*\\)[\\s\\S]*\\bdb\\.', flags: '', msg: 'There is still a database call inside the loop.' },
      { re: 'db\\.Brokers\\s*\\.\\s*(Single|First|Last|Find|Where\\s*\\(\\s*\\w+\\s*=>\\s*\\w+\\.Id\\s*==)', flags: '', msg: 'One broker per call is still one query per application.' }
    ],
    hints: [
      'Which brokers do you need? You can work that out from apps before touching the database.',
      'Collect the BrokerIds, load them with Where(b => ids.Contains(b.Id)), and turn the result into a Dictionary keyed by Id.'
    ],
    solution: `var ids = apps.Select(a => a.BrokerId).Distinct().ToList();
var brokers = db.Brokers
    .Where(b => ids.Contains(b.Id))
    .ToDictionary(b => b.Id);

var result = new List<string>();
foreach (var app in apps)
{
    var broker = brokers[app.BrokerId];
    result.Add($"{app.Id}: {broker.Name}");
}`,
    alts: [
`var ids = apps.Select(a => a.BrokerId).Distinct().ToList();
var names = db.Brokers
    .Where(b => ids.Contains(b.Id))
    .ToDictionary(b => b.Id, b => b.Name);
var result = apps
    .Select(a => $"{a.Id}: {names[a.BrokerId]}")
    .ToList();`
    ],
    why: 'Each Single() inside the loop is its own trip to SQL Server, so 2,000 applications cost 2,000 queries and 2,000 lots of network time. Collecting the broker ids first and asking for Where(b => ids.Contains(b.Id)) sends one query: EF Core 10 turns it into WHERE Id IN (@ids1, @ids2, ...). The dictionary then makes each lookup in the loop an instant in-memory one.' },

  { id: 'json-options-per-call', track: 'speed', sec: 'serialization', lang: 'cs',
    title: 'Turn a loan into camelCase JSON',
    task: 'This runs once per loan in a 50,000-row export, and every call repeats the same set-up before it writes any JSON. Keep the output identical but stop paying for that set-up on every call.',
    code: `public static string ToJson(Loan loan)
{
    var options = new JsonSerializerOptions
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };
    return JsonSerializer.Serialize(loan, options);
}`,
    must: [
      { re: 'JsonSerializer\\.Serialize\\s*\\(', flags: '', msg: 'Keep calling JsonSerializer.Serialize.' },
      { re: 'CamelCase|JsonSerializerDefaults\\.Web|JsonSerializerOptions\\.Web', flags: '', msg: 'Keep camelCase names, or the JSON changes.' },
      { re: '\\bstatic\\b[^;(]*\\bJsonSerializerOptions\\b|JsonSerializerOptions\\.Web', flags: '', msg: 'Make one options object that every call shares.' }
    ],
    mustNot: [
      { re: 'ToJson\\s*\\([^)]*\\)\\s*(=>[^;]*|\\{[^}]*)\\bnew\\b', flags: '', msg: 'ToJson still creates new options on every call.' }
    ],
    hints: [
      'The options object carries a cache of what the serializer learned about Loan. A new one starts empty every time.',
      'Move the options into a static readonly field and pass that field to Serialize.'
    ],
    solution: `static readonly JsonSerializerOptions Options = new()
{
    PropertyNamingPolicy = JsonNamingPolicy.CamelCase
};

public static string ToJson(Loan loan)
{
    return JsonSerializer.Serialize(loan, Options);
}`,
    alts: [
`public static string ToJson(Loan loan) =>
    JsonSerializer.Serialize(loan, JsonSerializerOptions.Web);`,
`private static readonly JsonSerializerOptions CamelOptions =
    new(JsonSerializerDefaults.Web);

public static string ToJson(Loan loan) =>
    JsonSerializer.Serialize(loan, CamelOptions);`
    ],
    why: 'An options object holds a cache of what the serializer has worked out about each type: its properties, names and converters. A new object per call has to be built and hooked up to a cache before any JSON is written, 50,000 times over. Newer .NET versions soften this, but in a quick test of this code one shared instance still ran about twice as fast and made about half the garbage. One static readonly instance, shared by every call and thread, builds the cache once. JsonSerializerOptions.Web is a ready-made shared instance that already uses camelCase.' },

  { id: 'ordinal-ignore-case', track: 'speed', sec: 'strings', lang: 'cs',
    title: 'Count the rows for one state, ignoring case',
    task: 'This runs over half a million rows, and every comparison makes two new lowercase strings that are thrown away at once. Compare ignoring case without making any new strings.',
    code: `static int CountState(List<string> rows, string wanted)
{
    int count = 0;
    foreach (var state in rows)
        if (state.ToLower() == wanted.ToLower())
            count++;
    return count;
}`,
    must: [
      { re: 'OrdinalIgnoreCase', flags: '', msg: 'Let the comparison itself ignore case.' },
      { re: '\\bEquals\\s*\\(|\\bCompare\\s*\\(', flags: '', msg: 'Compare with an Equals (or Compare) call that takes a comparison type.' },
      { re: '\\bforeach\\b|\\.Count\\s*\\(', flags: '', msg: 'Keep counting over the rows.' }
    ],
    mustNot: [
      { re: 'To(Lower|Upper)(Invariant)?\\s*\\(', flags: '', msg: 'ToLower and ToUpper still build a new string for every row.' },
      { re: '(CurrentCulture|InvariantCulture)IgnoreCase', flags: '', msg: "Culture-aware comparison is slower, and codes don't need it." }
    ],
    hints: [
      'string.Equals has an overload that takes a StringComparison.',
      'StringComparison.OrdinalIgnoreCase compares the characters in place and ignores case as it goes.'
    ],
    solution: `static int CountState(List<string> rows, string wanted)
{
    int count = 0;
    foreach (var state in rows)
        if (string.Equals(state, wanted,
                StringComparison.OrdinalIgnoreCase))
            count++;
    return count;
}`,
    alts: [
`static int CountState(List<string> rows, string wanted) =>
    rows.Count(s =>
        s.Equals(wanted, StringComparison.OrdinalIgnoreCase));`,
`static int CountState(List<string> rows, string wanted)
{
    var cmp = StringComparer.OrdinalIgnoreCase;
    int count = 0;
    foreach (var state in rows)
        if (cmp.Equals(state, wanted)) count++;
    return count;
}`
    ],
    why: "ToLower() builds a brand-new string each time, so 500,000 rows means a million short-lived strings for the garbage collector to clear up. string.Equals(a, b, StringComparison.OrdinalIgnoreCase) compares the characters where they already are and ignores case as it goes. Ordinal is also the right rule for codes like state names: it doesn't change with the server's culture." },

  { id: 'readlines-count', track: 'speed', sec: 'streams', lang: 'cs',
    title: 'Count the debit lines in a bank statement file',
    task: 'For a 2 GB statement this needs several gigabytes of memory before it counts a single line. Count the same lines while holding only one line in memory at a time.',
    code: `// bank statement: one transaction per line, often 2 GB
static int CountDebits(string path)
{
    string[] lines = File.ReadAllLines(path);
    int count = 0;
    foreach (var line in lines)
        if (line.StartsWith('D'))
            count++;
    return count;
}`,
    must: [
      { re: 'File\\.ReadLines(Async)?\\s*\\(|\\.ReadLine(Async)?\\s*\\(', flags: '', msg: 'Read the file a line at a time.' },
      { re: 'StartsWith\\s*\\(\\s*[\'"]D|\\[0\\]\\s*==\\s*\'D\'', flags: '', msg: 'Keep counting only the lines that start with D.' }
    ],
    mustNot: [
      { re: 'ReadAll(Lines|Text|Bytes)', flags: '', msg: 'ReadAll... loads the whole file into memory first.' },
      { re: 'ReadLines\\s*\\([^)]*\\)\\s*\\.\\s*To(List|Array)\\s*\\(', flags: '', msg: 'ToList or ToArray loads every line into memory again.' }
    ],
    hints: [
      'ReadAllLines builds an array of every line before the loop starts. Is there a File method that hands you lines as you go?',
      'File.ReadLines(path) is lazy: foreach over it reads one line per pass.'
    ],
    solution: `// bank statement: one transaction per line, often 2 GB
static int CountDebits(string path)
{
    int count = 0;
    foreach (var line in File.ReadLines(path))
        if (line.StartsWith('D'))
            count++;
    return count;
}`,
    alts: [
`static int CountDebits(string path) =>
    File.ReadLines(path).Count(l => l.StartsWith('D'));`,
`static int CountDebits(string path)
{
    using var reader = new StreamReader(path);
    int count = 0;
    string? line;
    while ((line = reader.ReadLine()) is not null)
        if (line.StartsWith('D'))
            count++;
    return count;
}`
    ],
    why: 'File.ReadAllLines reads the whole file and keeps every line as a string before your loop starts. .NET strings use two bytes per character, so a 2 GB text file becomes about 4 GB of memory. File.ReadLines hands over lines one at a time as the loop asks for them, so only the current line is held, and the count comes out the same.' },

  { id: 'linq-reenumerate-loop', track: 'speed', sec: 'linq', lang: 'cs',
    title: 'Print the loans over $500,000',
    task: 'With 20,000 loans this takes seconds: on every pass the loop runs the filter again from the first loan, twice. Print the same lines while going through the loans only once.',
    code: `var big = loans.Where(l => l.Amount > 500_000m);
for (int i = 0; i < big.Count(); i++)
{
    var loan = big.ElementAt(i);
    Console.WriteLine($"{loan.Id} {loan.Amount}");
}`,
    must: [
      { re: '\\.Where\\s*\\(', flags: '', msg: 'Keep the Where filter.' },
      { re: 'Console\\.WriteLine\\s*\\(', flags: '', msg: 'Keep printing each loan.' }
    ],
    mustNot: [
      { re: '\\bElementAt(OrDefault)?\\s*\\(', flags: '', msg: 'ElementAt(i) walks the query from the start to reach item i.' },
      { re: '\\.Skip\\s*\\(', flags: '', msg: 'Skip(i) also walks the query from the start every time.' },
      { re: '\\bfor\\s*\\([^;]*;[^;]*\\.Count\\s*\\(\\s*\\)', flags: '', msg: 'Count() in the loop condition runs the query again on every pass.' }
    ],
    hints: [
      'big is not a list. It is a query that runs every time something reads it.',
      'A foreach over big runs it once. If you really need an index, call ToList() once and use the list.'
    ],
    solution: `var big = loans.Where(l => l.Amount > 500_000m);
foreach (var loan in big)
    Console.WriteLine($"{loan.Id} {loan.Amount}");`,
    alts: [
`var big = loans.Where(l => l.Amount > 500_000m).ToList();
for (int i = 0; i < big.Count; i++)
{
    var loan = big[i];
    Console.WriteLine($"{loan.Id} {loan.Amount}");
}`,
`foreach (var loan in loans.Where(x => x.Amount > 500_000m))
{
    Console.WriteLine($"{loan.Id} {loan.Amount}");
}`
    ],
    why: 'big is a recipe, not a list. Every Count() and every ElementAt(i) runs the recipe again from the first loan, so the loop does roughly n x n work. A single foreach runs the filter once and prints each match as it finds it. If you need the results more than once, call ToList() once and reuse the list.' },

  { id: 'parallel-sum-race', track: 'fix', sec: 'concurrency', lang: 'cs',
    title: 'Add up the balances of every loan in parallel',
    task: 'The total comes out different on every run, and it is always a little short. Make every balance count, with or without the parallel loop.',
    code: `static decimal TotalBalance(List<Loan> loans)
{
    decimal total = 0m;
    Parallel.ForEach(loans, loan =>
    {
        total += loan.Balance;
    });
    return total;
}`,
    must: [
      { re: '\\.Balance\\b', flags: '', msg: 'Keep adding up each loan\'s Balance.' },
      { re: 'lock\\s*\\([^)]*\\)\\s*\\{?\\s*\\w+\\s*(\\+|=\\s*\\w+\\s*\\+)|\\.Sum\\s*\\(|Interlocked\\.Add\\s*\\(', flags: '', msg: 'Two threads can still read the same old total, and one write then wipes out the other. Let only one thread at a time do the adding.' }
    ],
    mustNot: [
      { re: '=>\\s*\\{?\\s*\\w+\\s*(\\+=|=\\s*\\w+\\s*\\+)', flags: '', msg: 'The loop body still adds to the shared total with no lock around it.' },
      { re: 'lock\\s*\\(\\s*new\\b', flags: '', msg: 'A new object on every lock means each thread locks its own object, so nobody ever waits.' }
    ],
    hints: [
      'total += loan.Balance is really three steps: read total, add, write it back. Picture two threads doing those steps at the same moment.',
      'Put the += inside lock (gate) { ... } with one gate object shared by every thread. Or ask whether you need threads at all: loans.Sum(l => l.Balance).'
    ],
    solution: `static decimal TotalBalance(List<Loan> loans)
{
    decimal total = 0m;
    var gate = new Lock();
    Parallel.ForEach(loans, loan =>
    {
        lock (gate)
        {
            total += loan.Balance;
        }
    });
    return total;
}`,
    alts: [
`static decimal TotalBalance(List<Loan> loans) =>
    loans.Sum(l => l.Balance);`,
`static decimal TotalBalance(List<Loan> loans) =>
    loans.AsParallel().Sum(loan => loan.Balance);`,
`static decimal TotalBalance(List<Loan> loans)
{
    decimal total = 0m;
    object sync = new();
    Parallel.ForEach(loans,
        () => 0m,
        (loan, state, sub) => sub + loan.Balance,
        sub => { lock (sync) total += sub; });
    return total;
}`
    ],
    why: 'total += x reads total, adds, and writes the result back. Two threads can read the same old total, and the second write wipes out the first, so balances go missing and the answer changes from run to run. A lock lets one thread at a time do all three steps. Interlocked has no decimal version. For plain in-memory numbers, Sum on one thread is usually fastest anyway; AsParallel().Sum and the localInit/localFinally overload give each thread its own subtotal and combine them once at the end.' },

  { id: 'static-dictionary-cache', track: 'fix', sec: 'caching', lang: 'cs',
    title: 'Cache product rates in a singleton service',
    task: 'Under load this cache now and then throws InvalidOperationException, and on .NET Framework the same code has left a request spinning at 100% CPU. Many requests use the one instance at the same moment: make it safe for that.',
    code: `// registered with AddSingleton: one instance for all requests
public class RateCache(IRateStore store)
{
    private readonly Dictionary<string, decimal> _rates = new();
    public decimal Get(string productCode)
    {
        if (!_rates.TryGetValue(productCode, out var rate))
        {
            rate = store.Load(productCode);
            _rates[productCode] = rate;
        }
        return rate;
    }
}`,
    must: [
      { re: '\\bdecimal\\s+Get\\s*\\(', flags: '', msg: 'Keep the Get method that returns the rate.' },
      { re: '\\.Load\\b', flags: '', msg: 'Keep loading a missing rate from the store.' },
      { re: 'ConcurrentDictionary\\s*<|lock\\s*\\([^)]*\\)[^}]*(TryGetValue|ContainsKey|GetValueOrDefault)', flags: '', msg: 'Two requests can still read and write the plain Dictionary at the same moment. Use a dictionary made for that, or lock around every read as well as every write.' }
    ],
    mustNot: [
      { re: 'lock\\s*\\(\\s*new\\b', flags: '', msg: 'A new object on every lock means each request locks its own object, so nobody ever waits.' },
      { re: '\\[\\s*ThreadStatic\\s*\\]|ThreadLocal\\s*<', flags: '', msg: 'One cache per thread hides the race but loads every rate again on every thread. Share one safe dictionary.' }
    ],
    hints: [
      'Dictionary is safe for many readers only while nobody writes. A singleton is shared by every request, so two of them can add a code at once.',
      'Swap it for ConcurrentDictionary<string, decimal> and let GetOrAdd(productCode, store.Load) do the look-up-or-load in one call.'
    ],
    solution: `// registered with AddSingleton: one instance for all requests
public class RateCache(IRateStore store)
{
    private readonly ConcurrentDictionary<string, decimal>
        _rates = new();

    public decimal Get(string productCode) =>
        _rates.GetOrAdd(productCode, store.Load);
}`,
    alts: [
`public class RateCache(IRateStore store)
{
    private readonly Dictionary<string, decimal> _rates = new();
    private readonly Lock _gate = new();
    public decimal Get(string code)
    {
        lock (_gate)
        {
            if (!_rates.TryGetValue(code, out var rate))
                _rates[code] = rate = store.Load(code);
            return rate;
        }
    }
}`,
`public class RateCache(IRateStore store)
{
    private readonly ConcurrentDictionary<string, decimal>
        _rates = new(StringComparer.Ordinal);

    public decimal Get(string code)
    {
        if (!_rates.TryGetValue(code, out var rate))
            _rates[code] = rate = store.Load(code);
        return rate;
    }
}`
    ],
    why: 'Dictionary is only safe for many readers when nobody is writing. A singleton is shared by every request, so two requests can add a code at the same moment and leave its internal arrays half-updated: later look-ups can throw, miss a rate that was added, or, on older runtimes, loop forever. ConcurrentDictionary is built for many threads. GetOrAdd can call Load twice when two requests race for the same new code, which is harmless for a rate look-up; wrap the value in Lazy<T> if a load must only ever run once.' },

  { id: 'open-redirect-returnurl', track: 'fix', sec: 'security', lang: 'cs',
    title: 'Send the user back where they were after signing in',
    task: 'A phishing email links to your real sign-in page with returnUrl set to a look-alike site. After a genuine sign-in your app sends the user straight there. Only follow returnUrl when it points inside this app.',
    code: `[HttpPost("signin")]
public async Task<IActionResult> SignIn(
    SignInForm form, string? returnUrl)
{
    if (!await _auth.CheckAsync(form))
        return View(form);

    await _auth.SignInAsync(form.UserName);
    return Redirect(returnUrl ?? "/");
}`,
    must: [
      { re: 'SignInAsync\\s*\\(', flags: '', msg: 'Keep signing the user in.' },
      { re: 'Redirect\\w*\\s*\\(', flags: '', msg: 'Still send the user somewhere once they are signed in.' },
      { re: '([(!=&|]|\\breturn)\\s*(this\\.)?Url\\.IsLocalUrl\\s*\\(|LocalRedirect\\w*\\s*\\(', flags: '', msg: 'returnUrl is still followed wherever it points. Check that it is a local URL, and use the answer.' }
    ],
    mustNot: [
      { re: 'StartsWith\\s*\\(\\s*["\']/', flags: '', msg: 'A URL that starts with / can still leave the site: //evil.example is another host.' },
      { re: 'UriKind\\.Relative\\b', flags: '', msg: '//evil.example counts as a relative URI too, so that test lets it through.' }
    ],
    hints: [
      'Anyone can put any returnUrl in a link to your sign-in page. Redirect follows it, even to another site.',
      'Url.IsLocalUrl(returnUrl) is true only for paths on this site. Fall back to "/" when it is false, or use LocalRedirect.'
    ],
    solution: `[HttpPost("signin")]
public async Task<IActionResult> SignIn(
    SignInForm form, string? returnUrl)
{
    if (!await _auth.CheckAsync(form))
        return View(form);

    await _auth.SignInAsync(form.UserName);
    if (!Url.IsLocalUrl(returnUrl))
        returnUrl = "/";
    return Redirect(returnUrl);
}`,
    alts: [
`[HttpPost("signin")]
public async Task<IActionResult> SignIn(
    SignInForm form, string? returnUrl)
{
    if (!await _auth.CheckAsync(form))
        return View(form);

    await _auth.SignInAsync(form.UserName);
    return LocalRedirect(returnUrl ?? "/");
}`,
`[HttpPost("signin")]
public async Task<IActionResult> SignIn(
    SignInForm form, string? returnUrl)
{
    if (!await _auth.CheckAsync(form))
        return View(form);

    await _auth.SignInAsync(form.UserName);
    return Url.IsLocalUrl(returnUrl)
        ? Redirect(returnUrl)
        : Redirect("/");
}`
    ],
    why: 'returnUrl comes from the link, so whoever wrote the link chooses it. Redirect follows it anywhere, and a user who has just signed in on your real page trusts the next page they see: the perfect place for a fake "session expired, sign in again" form. Url.IsLocalUrl accepts only paths on this site such as /loans/42, and rejects https://..., //host and /\\host. LocalRedirect makes the same check but throws (an error page) instead of falling back to the home page.' },

  { id: 'record-with-shared-list', track: 'fix', sec: 'language', lang: 'cs',
    title: 'Make a draft copy of an application with one more applicant',
    task: 'Adding a co-applicant to the draft also adds them to the saved application it was copied from. Make the draft hold its own applicants so the saved one stays as it was.',
    code: `public record LoanApp(int Id, List<string> Applicants);

static LoanApp DraftWith(LoanApp saved, string coApplicant)
{
    var draft = saved with { };
    draft.Applicants.Add(coApplicant);
    return draft;
}`,
    must: [
      { re: '\\brecord\\s+\\w+\\s*\\(', flags: '', msg: 'Keep LoanApp a positional record.' },
      { re: 'Applicants\\s*=\\s*(\\[|new\\b|[\\w.]+\\.(ToList|ToImmutableList|ToArray|Add|Append|Concat)\\s*\\()|\\bnew(\\s+\\w+)?\\s*\\(\\s*[\\w.]+\\s*,\\s*(\\[|new\\b|[\\w.]+\\.(To\\w+|Append|Concat)\\s*\\()', flags: '', msg: 'The draft still shares the saved application\'s list. Give it a list of its own.' }
    ],
    mustNot: [
      { re: '\\bwith\\s*\\{\\s*\\}', flags: '', msg: 'with { } copies the reference to the same List, not the list itself.' }
    ],
    hints: [
      'with makes a shallow copy: the draft\'s Applicants property points at the very same List object as the saved one.',
      'Set Applicants inside the with block to a new list: [.. saved.Applicants, coApplicant], or new List<string>(saved.Applicants) and then Add.'
    ],
    solution: `public record LoanApp(int Id, List<string> Applicants);

static LoanApp DraftWith(LoanApp saved, string coApplicant)
{
    var draft = saved with
    {
        Applicants = [.. saved.Applicants, coApplicant]
    };
    return draft;
}`,
    alts: [
`public record LoanApp(int Id, List<string> Applicants);

static LoanApp DraftWith(LoanApp saved, string coApplicant)
{
    var draft = saved with
    {
        Applicants = saved.Applicants.ToList()
    };
    draft.Applicants.Add(coApplicant);
    return draft;
}`,
`public record LoanApp(int Id, IReadOnlyList<string> Applicants);

static LoanApp DraftWith(LoanApp saved, string coApplicant) =>
    saved with
    {
        Applicants = [.. saved.Applicants, coApplicant]
    };`,
`public record LoanApp(int Id, List<string> Applicants);

static LoanApp DraftWith(LoanApp saved, string coApplicant) =>
    new(saved.Id,
        new List<string>(saved.Applicants) { coApplicant });`
    ],
    why: 'with copies each property\'s value into a new record. For a List that value is a reference, so the draft and the saved application point at the same list and Add changes both. Records only give you value-like behaviour for the record itself, not for the collections inside it. Build a new list for the draft, or declare the property as IReadOnlyList or ImmutableList so the shared list has no Add to call in the first place.' },

  { id: 'semaphore-not-released', track: 'fix', sec: 'async', lang: 'cs',
    title: 'Allow only one valuation order at a time',
    task: 'After one order to the valuer fails, every later order waits forever until the app is restarted. Make sure the slot is handed back however the call ends.',
    code: `private static readonly SemaphoreSlim Gate = new(1, 1);

public async Task<string> OrderValuationAsync(int loanId)
{
    await Gate.WaitAsync();
    var report = await _valex.OrderAsync(loanId);
    Gate.Release();
    return report;
}`,
    must: [
      { re: '\\.WaitAsync\\s*\\(', flags: '', msg: 'Keep waiting for the slot with WaitAsync.' },
      { re: '\\.OrderAsync\\s*\\(', flags: '', msg: 'Keep sending the order.' },
      { re: 'finally\\s*\\{?\\s*[\\w.]+\\.Release\\s*\\(', flags: '', msg: 'If OrderAsync throws, Release is skipped and the slot is never handed back. Release it in a finally block.' }
    ],
    mustNot: [
      { re: 'try\\s*\\{\\s*await\\s+[\\w.]+\\.WaitAsync', flags: '', msg: 'Take the slot before try. If WaitAsync itself is cancelled, finally would hand back a slot you never had.' }
    ],
    hints: [
      'When OrderAsync throws, the method leaves at that line. Which line never runs?',
      'Wrap the call in try { ... } finally { Gate.Release(); }, with the WaitAsync just above the try.'
    ],
    solution: `private static readonly SemaphoreSlim Gate = new(1, 1);

public async Task<string> OrderValuationAsync(int loanId)
{
    await Gate.WaitAsync();
    try
    {
        return await _valex.OrderAsync(loanId);
    }
    finally
    {
        Gate.Release();
    }
}`,
    alts: [
`private static readonly SemaphoreSlim Gate = new(1, 1);

public async Task<string> OrderValuationAsync(int loanId)
{
    await Gate.WaitAsync();
    string report;
    try { report = await _valex.OrderAsync(loanId); }
    finally { Gate.Release(); }
    return report;
}`,
`private static readonly SemaphoreSlim Gate = new(1, 1);

public async Task<string> OrderValuationAsync(
    int loanId, CancellationToken ct = default)
{
    await Gate.WaitAsync(ct);
    try
    {
        return await _valex.OrderAsync(loanId);
    }
    finally { Gate.Release(); }
}`
    ],
    why: 'When OrderAsync throws, the method leaves at that line and Release never runs. The only slot stays taken, so every later WaitAsync waits for ever: one failed call blocks all valuations until a restart. A finally block runs however the try ends: return, exception or cancellation. Take the slot just before try, so a cancelled WaitAsync never hands back a slot it did not get.' },

  { id: 'vb-handler-twice', track: 'fix', sec: 'vb', lang: 'vb',
    title: 'Save a note when the Save button is clicked',
    task: 'Every click of Save adds the note twice. Wire the button up so one click saves it once.',
    code: `Partial Class LoanNotes
    Inherits System.Web.UI.Page

    Protected Overrides Sub OnInit(e As EventArgs)
        MyBase.OnInit(e)
        AddHandler btnSave.Click, AddressOf btnSave_Click
    End Sub

    Protected Sub btnSave_Click(sender As Object,
            e As EventArgs) Handles btnSave.Click
        _notes.Add(txtNote.Text)
    End Sub
End Class`,
    must: [
      { re: '\\.Add\\s*\\(', flags: 'i', msg: 'Keep saving the note.' },
      { re: 'Handles\\s+\\w+\\.Click|AddHandler\\s+\\w+\\.Click', flags: 'i', msg: 'The button still has to be wired to the handler, once.' }
    ],
    mustNot: [
      { re: '^(?=[\\s\\S]*\\bHandles\\s+\\w+\\.Click)(?=[\\s\\S]*\\bAddHandler\\s+\\w+\\.Click)', flags: 'i', msg: 'The Click event is still wired twice: once by Handles and once by AddHandler.' },
      { re: 'AddHandler\\s+(\\w+)\\.Click[\\s\\S]*AddHandler\\s+\\1\\.Click', flags: 'i', msg: 'Two AddHandler lines for the same Click still run the save twice.' }
    ],
    hints: [
      'An event calls every handler connected to it. Count the ways btnSave_Click gets connected to btnSave.Click.',
      'Keep one: the Handles clause is the usual way in code-behind, so delete the AddHandler line (and the OnInit it sits in).'
    ],
    solution: `Partial Class LoanNotes
    Inherits System.Web.UI.Page

    Protected Sub btnSave_Click(sender As Object,
            e As EventArgs) Handles btnSave.Click
        _notes.Add(txtNote.Text)
    End Sub
End Class`,
    alts: [
`Partial Class LoanNotes
    Inherits System.Web.UI.Page

    Protected Overrides Sub OnInit(e As EventArgs)
        MyBase.OnInit(e)
        AddHandler btnSave.Click, AddressOf btnSave_Click
    End Sub

    Protected Sub btnSave_Click(sender As Object,
            e As EventArgs)
        _notes.Add(txtNote.Text)
    End Sub
End Class`
    ],
    why: 'Handles btnSave.Click already connects the handler when the page object is built. AddHandler connects the same handler a second time, and an event calls every connected handler, so one click saves twice. Use one way only: Handles is the usual one in code-behind; AddHandler is for controls created at run time. The same double run happens with AutoEventWireup="true" plus Handles Me.Load on Page_Load.' },

  { id: 'sql-month-between', track: 'fix', sec: 'audit', lang: 'sql',
    title: 'List the audit entries for one month',
    task: 'For January the report leaves out every change made on 31 January except any at exactly midnight. Make it cover the whole month, and nothing from the next one.',
    code: `CREATE OR ALTER PROCEDURE dbo.usp_AuditForMonth
    @MonthStart date  -- e.g. '2026-01-01'
AS
BEGIN
    -- ChangedAt is datetime2(3)
    SELECT AuditId, LoanId, ChangedBy, ChangedAt
    FROM dbo.LoanAudit
    WHERE ChangedAt BETWEEN @MonthStart
                        AND EOMONTH(@MonthStart)
    ORDER BY ChangedAt;
END`,
    must: [
      { re: 'SELECT\\s+AuditId', flags: 'i', msg: 'Keep the SELECT of the audit columns.' },
      { re: 'ChangedAt\\s*>=|<=\\s*ChangedAt\\b|CAST\\s*\\(\\s*ChangedAt\\s+AS\\s+date\\s*\\)|CONVERT\\s*\\(\\s*date\\s*,\\s*ChangedAt\\s*\\)', flags: 'i', msg: 'Start the range at the first instant of the month: ChangedAt >= @MonthStart.' },
      { re: 'ChangedAt\\s*<(?!=)|>\\s*ChangedAt\\b|CAST\\s*\\(\\s*ChangedAt\\s+AS\\s+date\\s*\\)|CONVERT\\s*\\(\\s*date\\s*,\\s*ChangedAt\\s*\\)', flags: 'i', msg: 'End the range with < the first instant of the next month, so all of the last day counts.' }
    ],
    mustNot: [
      { re: 'ChangedAt\\s+BETWEEN\\b', flags: 'i', msg: 'BETWEEN ... EOMONTH stops at midnight at the start of the last day.' },
      { re: 'ChangedAt\\s*<=|>=\\s*ChangedAt\\b', flags: 'i', msg: '<= takes in the end value itself: either midnight of the last day (too early) or of the next month (too late).' },
      { re: '<\\s*EOMONTH\\s*\\(', flags: 'i', msg: 'EOMONTH is the last day at midnight, so < it drops that whole day. Add a day to it.' },
      { re: '<=\\s*DATEADD\\s*\\(\\s*(month|mm|m)\\s*,|BETWEEN\\s+@\\w+\\s+AND\\s+DATEADD\\s*\\(\\s*(month|mm|m)\\s*,', flags: 'i', msg: 'That also takes in the 1st of the next month.' },
      { re: '23:59|DATEADD\\s*\\(\\s*(second|ss|s|millisecond|ms|microsecond|mcs|nanosecond|ns)\\s*,\\s*-', flags: 'i', msg: 'Stopping just before midnight still misses values in that last moment: datetime2 keeps fractions of a second.' }
    ],
    hints: [
      'EOMONTH returns a date. Compared with a datetime2 column, a date means midnight at the start of that day.',
      'Use a half-open range: ChangedAt >= @MonthStart AND ChangedAt < DATEADD(month, 1, @MonthStart).'
    ],
    solution: `CREATE OR ALTER PROCEDURE dbo.usp_AuditForMonth
    @MonthStart date  -- e.g. '2026-01-01'
AS
BEGIN
    -- ChangedAt is datetime2(3)
    SELECT AuditId, LoanId, ChangedBy, ChangedAt
    FROM dbo.LoanAudit
    WHERE ChangedAt >= @MonthStart
      AND ChangedAt <  DATEADD(month, 1, @MonthStart)
    ORDER BY ChangedAt;
END`,
    alts: [
`create or alter procedure dbo.usp_AuditForMonth
    @MonthStart date
as
begin
    select AuditId, LoanId, ChangedBy, ChangedAt
    from dbo.LoanAudit
    where ChangedAt >= @MonthStart
      and ChangedAt < dateadd(day, 1, eomonth(@MonthStart))
    order by ChangedAt;
end`,
`CREATE OR ALTER PROCEDURE dbo.usp_AuditForMonth
    @MonthStart date
AS
BEGIN
    SELECT AuditId, LoanId, ChangedBy, ChangedAt
    FROM dbo.LoanAudit
    WHERE CAST(ChangedAt AS date)
          BETWEEN @MonthStart AND EOMONTH(@MonthStart)
    ORDER BY ChangedAt;
END`
    ],
    why: 'BETWEEN includes both ends, but EOMONTH returns a date, and against a datetime2 column that means 31 January at 00:00:00. Anything later that day is left out. A half-open range, >= the first day and < the first day of the next month, takes in every instant of the month whatever the column\'s precision, with no 23:59:59.997 guessing, and it can still use an index on ChangedAt. Casting the column to date also works, but the half-open range is the habit that is right for every type.' },

  { id: 'sql-tran-no-xact-abort', track: 'fix', sec: 'dataaccess', lang: 'sql',
    title: 'Move a loan to a new broker and record the move',
    task: 'When the history INSERT fails (a duplicate key, say), the UPDATE is still committed: the loan has moved but no history row says so. Make the two changes succeed or fail together.',
    code: `CREATE OR ALTER PROCEDURE dbo.usp_MoveLoan
    @LoanId int, @NewBrokerId int
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    UPDATE dbo.Loan SET BrokerId = @NewBrokerId
    WHERE LoanId = @LoanId;
    INSERT dbo.LoanBrokerHistory (LoanId, BrokerId)
    VALUES (@LoanId, @NewBrokerId);
    COMMIT;
END`,
    must: [
      { re: '\\bUPDATE\\s+', flags: 'i', msg: 'Keep the UPDATE of the loan.' },
      { re: '\\bINSERT\\s+', flags: 'i', msg: 'Keep the INSERT of the history row.' },
      { re: '\\bBEGIN\\s+TRAN(SACTION)?\\b', flags: 'i', msg: 'Keep both changes in one transaction.' },
      { re: 'SET\\s+(\\w+\\s*,\\s*)*XACT_ABORT\\s+ON\\b|BEGIN\\s+CATCH[\\s\\S]*?\\bROLLBACK\\b', flags: 'i', msg: 'A failed INSERT still ends only that statement, and the procedure goes on to COMMIT. Make an error undo the whole transaction.' },
      { re: '^(?![\\s\\S]*\\bBEGIN\\s+CATCH)|\\bTHROW\\b|\\bRAISERROR\\b', flags: 'i', msg: 'Re-raise the error in CATCH (THROW;), or the caller thinks the move worked.' }
    ],
    mustNot: [
      { re: 'SET\\s+(\\w+\\s*,\\s*)*XACT_ABORT\\s+OFF\\b', flags: 'i', msg: 'XACT_ABORT OFF is the default that lets the procedure carry on after the error.' }
    ],
    hints: [
      'With the default settings a key violation ends only the statement that failed. What runs next?',
      'Add SET XACT_ABORT ON; at the top, or wrap the work in BEGIN TRY ... END TRY BEGIN CATCH IF @@TRANCOUNT > 0 ROLLBACK; THROW; END CATCH.'
    ],
    solution: `CREATE OR ALTER PROCEDURE dbo.usp_MoveLoan
    @LoanId int, @NewBrokerId int
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRANSACTION;
    UPDATE dbo.Loan SET BrokerId = @NewBrokerId
    WHERE LoanId = @LoanId;
    INSERT dbo.LoanBrokerHistory (LoanId, BrokerId)
    VALUES (@LoanId, @NewBrokerId);
    COMMIT;
END`,
    alts: [
`CREATE OR ALTER PROCEDURE dbo.usp_MoveLoan
    @LoanId int, @NewBrokerId int
AS
BEGIN
    BEGIN TRY
        BEGIN TRAN;
        UPDATE dbo.Loan SET BrokerId = @NewBrokerId
        WHERE LoanId = @LoanId;
        INSERT dbo.LoanBrokerHistory (LoanId, BrokerId)
        VALUES (@LoanId, @NewBrokerId);
        COMMIT;
    END TRY
    BEGIN CATCH IF @@TRANCOUNT > 0 ROLLBACK; THROW; END CATCH
END`,
`create or alter procedure dbo.usp_MoveLoan
    @LoanId int, @NewBrokerId int
as
begin
    set nocount on;
    set xact_abort on;
    begin tran;
    update dbo.Loan set BrokerId = @NewBrokerId
    where LoanId = @LoanId;
    insert into dbo.LoanBrokerHistory (LoanId, BrokerId)
    values (@LoanId, @NewBrokerId);
    commit;
end`
    ],
    why: 'With XACT_ABORT OFF, the default, many run-time errors such as a key violation end only the statement that failed. The procedure carries on to COMMIT, and the UPDATE is saved without its history row. SET XACT_ABORT ON makes such an error roll back the whole transaction and stop the procedure. TRY/CATCH with ROLLBACK and THROW does the same and lets you log first; THROW makes sure the caller still sees the error.' },

  { id: 'dictionary-count-one-lookup', track: 'speed', sec: 'perf', lang: 'cs',
    title: 'Count the repayments for each loan',
    task: 'This tallies about a million repayment rows, and for every loan it has already seen it looks the same key up three times. Build the same counts with fewer lookups per row.',
    code: `// repayments: about 1,000,000 rows
var counts = new Dictionary<int, int>();
foreach (var r in repayments)
{
    if (counts.ContainsKey(r.LoanId))
        counts[r.LoanId] = counts[r.LoanId] + 1;
    else
        counts.Add(r.LoanId, 1);
}`,
    must: [
      { re: 'Dictionary', flags: '', msg: 'Keep building a dictionary of counts by loan id.' },
      { re: '\\bforeach\\b|\\bfor\\s*\\(|\\bCountBy\\s*\\(', flags: '', msg: 'Keep going through every repayment.' },
      { re: '\\+\\+|\\+=\\s*1\\b|\\+\\s*1\\b|\\bCountBy\\s*\\(', flags: '', msg: 'Keep adding one to the count for each repayment.' }
    ],
    mustNot: [
      { re: '\\bContainsKey\\s*\\(', flags: '', msg: 'ContainsKey is a lookup of its own, and the indexer then looks the key up again.' },
      { re: '(\\w+)\\[[^\\]]+\\]\\s*=\\s*\\1\\s*\\[', flags: '', msg: 'Reading and then writing through the indexer is two more lookups.' },
      { re: '\\w+\\[[^\\]]+\\]\\s*(\\+\\+|\\+=)', flags: '', msg: 'counts[key]++ is a read and a write through the indexer: two lookups, and it throws for a new key.' },
      { re: '\\.GroupBy\\s*\\(', flags: '', msg: 'GroupBy keeps every row in a list per loan just so you can count it.' }
    ],
    hints: [
      'ContainsKey, the indexer read and the indexer write each hash the key and search for it. Is there a call that finds the slot once?',
      'CollectionsMarshal.GetValueRefOrAddDefault(counts, key, out _) returns a ref to the count (0 for a new key), so n++ updates it in place. TryGetValue plus one write is a smaller step.'
    ],
    solution: `// repayments: about 1,000,000 rows
var counts = new Dictionary<int, int>();
foreach (var r in repayments)
{
    ref int n = ref CollectionsMarshal
        .GetValueRefOrAddDefault(counts, r.LoanId, out _);
    n++;
}`,
    alts: [
`var counts = new Dictionary<int, int>();
foreach (var r in repayments)
{
    counts.TryGetValue(r.LoanId, out int n);
    counts[r.LoanId] = n + 1;
}`,
`var counts = repayments
    .CountBy(r => r.LoanId)
    .ToDictionary();`
    ],
    why: 'For a loan already in the dictionary the starting code finds its key three times: ContainsKey, the indexer read and the indexer write each hash the key and search the bucket. CollectionsMarshal.GetValueRefOrAddDefault does that once and hands back a reference to the stored count (adding 0 for a new key), so n++ changes it where it sits. TryGetValue plus one write gets it down to two. The counts come out the same. Don\'t add to or remove from the dictionary while you hold the ref.' },

  { id: 'split-one-field-span', track: 'speed', sec: 'memory', lang: 'cs',
    title: 'Count the CSV lines for one state',
    task: 'Each line has a dozen fields, and to read the fourth one this builds an array plus a new string for every field: 3 million lines makes about 40 million throwaway objects. Read the state field without making any new strings.',
    code: `// 3 million lines like "1042,Smith,350000,NSW,2026-01-05,..."
static int CountInState(List<string> lines, string state)
{
    int count = 0;
    foreach (var line in lines)
        if (line.Split(',')[3] == state)
            count++;
    return count;
}`,
    must: [
      { re: 'AsSpan\\s*\\(|ReadOnlySpan\\s*<\\s*char\\s*>', flags: '', msg: 'Look at the line through a span instead of cutting it into strings.' },
      { re: '(SequenceEqual|Equals)\\s*\\([^)]*\\bstate\\b', flags: '', msg: 'Compare the field with state using SequenceEqual (or Equals).' },
      { re: '\\b3\\b', flags: '', msg: 'Keep reading the fourth field (index 3, after three commas).' },
      { re: '\\+\\+|\\+=', flags: '', msg: 'Keep counting the matching lines.' }
    ],
    mustNot: [
      { re: '\\.Split\\s*\\([^)]*\\)\\s*\\[', flags: '', msg: 'string.Split still builds an array and a string for every field.' },
      { re: '=\\s*\\w+\\.Split\\s*\\(', flags: '', msg: 'Keeping the Split result still builds an array and a string for every field.' },
      { re: '\\.ToString\\s*\\(|\\bSubstring\\s*\\(', flags: '', msg: 'ToString and Substring make a new string for every line again.' },
      { re: '==\\s*state\\b', flags: '', msg: 'On spans, == checks whether both point at the same memory, not whether the text matches. Use SequenceEqual.' }
    ],
    hints: [
      'line.AsSpan() is a view over the line\'s own characters. Slicing it makes no copies.',
      'Skip three commas with IndexOf(\',\') and slicing, cut the field at the next comma, then field.SequenceEqual(state). Or let span.Split(ranges, \',\') fill a small Span<Range> with where each field starts and ends.'
    ],
    solution: `static int CountInState(List<string> lines, string state)
{
    int count = 0;
    foreach (var line in lines)
    {
        var rest = line.AsSpan();
        for (int i = 0; i < 3; i++)
            rest = rest[(rest.IndexOf(',') + 1)..];
        int end = rest.IndexOf(',');
        var field = end < 0 ? rest : rest[..end];
        if (field.SequenceEqual(state)) count++;
    }
    return count;
}`,
    alts: [
`static int CountInState(List<string> lines, string state)
{
    Span<Range> parts = stackalloc Range[5];
    int count = 0;
    foreach (var line in lines)
    {
        var span = line.AsSpan();
        span.Split(parts, ',');
        if (span[parts[3]].SequenceEqual(state)) count++;
    }
    return count;
}`
    ],
    why: 'line.Split(\',\') allocates an array and one new string per field, about 13 objects per line here, all thrown away at once. AsSpan() is a window onto the characters already in the line, and slicing it only moves the window, so nothing new is allocated. SequenceEqual compares the characters exactly as == on strings does, so the count is the same for well-formed lines. In a quick test this cut allocations to zero and ran several times faster.' },

  { id: 'lock-only-the-shared-part', track: 'speed', sec: 'concurrency', lang: 'cs',
    title: 'Score every application on all cores',
    task: 'This runs on every core, but the whole body sits inside the lock, so only one application is scored at a time: 8 cores do the work of one. Get the same scores while letting the scoring itself run in parallel.',
    code: `// 2,000 applications; Score takes a few ms of CPU each
var results = new List<(int Id, int Score)>();
var gate = new object();
Parallel.ForEach(apps, app =>
{
    lock (gate)
    {
        int score = Scorer.Score(app);
        results.Add((app.Id, score));
    }
});`,
    must: [
      { re: '\\bScore\\s*\\(', flags: '', msg: 'Keep scoring each application with Scorer.Score.' },
      { re: 'Parallel\\.For(Each)?(Async)?\\s*\\(|\\.AsParallel\\s*\\(|Task\\.(Run|WhenAll)\\s*\\(', flags: '', msg: 'Keep spreading the work across cores.' },
      { re: '\\block\\s*\\(|Concurrent(Bag|Queue|Stack|Dictionary)|\\.AsParallel\\s*\\(', flags: '', msg: 'The results list is shared by every thread: keep the Add protected, or use a thread-safe collection.' },
      { re: '\\.Add\\s*\\(|\\.To(List|Array)\\s*\\(', flags: '', msg: 'Keep collecting an (Id, Score) for every application.' }
    ],
    mustNot: [
      { re: '\\block\\s*\\([^)]*\\)\\s*\\{[^}]*\\bScore\\s*\\(', flags: '', msg: 'Score still runs inside the lock, so threads still take turns.' },
      { re: '\\block\\s*\\([^)]*\\)\\s*[^{\\s][^;]*\\bScore\\s*\\(', flags: '', msg: 'Score is still called inside the locked statement.' },
      { re: '\\block\\s*\\(\\s*new\\b', flags: '', msg: 'A new object per lock means no two threads ever share it, so nothing is protected.' }
    ],
    hints: [
      'Which line touches something shared by every thread? Only that line needs the lock.',
      'Work out the score first, outside the lock, then lock just around results.Add. A ConcurrentBag or AsParallel().Select(...).ToList() also works.'
    ],
    solution: `// 2,000 applications; Score takes a few ms of CPU each
var results = new List<(int Id, int Score)>();
var gate = new object();
Parallel.ForEach(apps, app =>
{
    int score = Scorer.Score(app);
    lock (gate)
    {
        results.Add((app.Id, score));
    }
});`,
    alts: [
`var results = new ConcurrentBag<(int Id, int Score)>();
Parallel.ForEach(apps, app =>
    results.Add((app.Id, Scorer.Score(app))));`,
`var results = apps.AsParallel()
    .Select(app => (app.Id, Score: Scorer.Score(app)))
    .ToList();`
    ],
    why: 'A lock lets one thread in at a time, so anything inside it runs one after another however many cores you have. Score only reads its own application, so it is safe to run in parallel; only results.Add touches the shared list. Holding the lock for that one line means threads wait for microseconds, not milliseconds. Every version produces the same (Id, Score) pairs; as before, the order in the list is not fixed.' },

  { id: 'memorycache-rate-lookup', track: 'speed', sec: 'caching', lang: 'cs',
    title: 'Look up the interest rate for a product',
    task: 'Every quote waits about 40 ms on the database for a rate that changes once a day: around 300 identical queries a second. The business accepts a rate up to 10 minutes old. Ask the database at most once per product per 10 minutes.',
    code: `public class RateService(IRateStore store, IMemoryCache cache)
{
    // ~300 quotes a second; rates change once a day
    public Task<decimal> GetRateAsync(string product) =>
        store.LoadRateAsync(product); // ~40 ms query
}`,
    must: [
      { re: '\\bLoadRateAsync\\s*\\(', flags: '', msg: 'Keep loading the rate from the store when it isn\'t cached.' },
      { re: '\\bGetOrCreate(Async)?\\s*\\(|\\bTryGetValue\\s*\\(', flags: '', msg: 'Look in the cache before going to the database.' },
      { re: 'Expiration|TimeSpan\\.|\\.Set\\s*\\([^;]*,\\s*(DateTime|DateTimeOffset)', flags: '', msg: 'Give the cached rate an expiry, or it never picks up the next day\'s rate.' }
    ],
    mustNot: [
      { re: '\\b(GetOrCreate(Async)?|TryGetValue|Set)\\s*\\(\\s*"[^"{]*"\\s*,', flags: '', msg: 'A fixed key gives every product the same cached rate. Put the product in the key.' },
      { re: '\\bnew\\s+MemoryCache\\s*\\(', flags: '', msg: 'Use the injected IMemoryCache: one cache shared by the whole app.' },
      { re: 'TimeSpan\\.From(Hours|Days)\\s*\\(|FromMinutes\\s*\\(\\s*(1[1-9]|[2-9]\\d|\\d{3,})', flags: '', msg: 'That keeps a rate for longer than the 10 minutes the business accepts.' }
    ],
    hints: [
      'IMemoryCache is already injected. The rate for a product is the same for everyone for minutes at a time.',
      'cache.GetOrCreateAsync(key, entry => { entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10); return store.LoadRateAsync(product); }), with the product in the key.'
    ],
    solution: `public class RateService(IRateStore store, IMemoryCache cache)
{
    public async Task<decimal> GetRateAsync(string product) =>
        await cache.GetOrCreateAsync($"rate:{product}", e =>
        {
            e.AbsoluteExpirationRelativeToNow =
                TimeSpan.FromMinutes(10);
            return store.LoadRateAsync(product);
        });
}`,
    alts: [
`public class RateService(IRateStore store, IMemoryCache cache)
{
    public async Task<decimal> GetRateAsync(string product)
    {
        var key = "rate:" + product;
        if (cache.TryGetValue(key, out decimal rate))
            return rate;
        rate = await store.LoadRateAsync(product);
        cache.Set(key, rate, TimeSpan.FromMinutes(10));
        return rate;
    }
}`
    ],
    why: 'The first request for a product in each 10-minute window goes to the database; the rest read the rate from memory in well under a microsecond instead of waiting about 40 ms. The answer is the same rate the database would give, at most 10 minutes old, which is what the business agreed to. The product must be part of the key, or one product\'s rate is served for all. A few requests arriving at the same moment can still each load it once; HybridCache can stop that if it matters.' },

  { id: 'ef-executeupdate-release-locks', track: 'speed', sec: 'bulk', lang: 'cs',
    title: 'Release application locks older than two hours',
    task: 'On a busy night 30,000 applications match: EF Core loads and tracks every one, then sends an UPDATE per row. Clear the same two columns on the same rows with one statement, without loading them.',
    code: `// nightly: release application locks older than 2 hours
var cutoff = DateTime.UtcNow.AddHours(-2);
var stale = await db.Applications
    .Where(a => a.LockedBy != null && a.LockedAt < cutoff)
    .ToListAsync();
foreach (var app in stale)
{
    app.LockedBy = null;
    app.LockedAt = null;
}
await db.SaveChangesAsync();`,
    must: [
      { re: '\\.ExecuteUpdate(Async)?\\s*\\(', flags: '', msg: 'Let the database do the update in one statement.' },
      { re: '\\.Where\\s*\\([^;]*\\bLockedAt\\s*<', flags: '', msg: 'Keep the filter: only locks older than the cutoff.' },
      { re: '\\.Where\\s*\\([^;]*\\bLockedBy\\s*(!=\\s*null|is\\s+not\\s+null)', flags: '', msg: 'Keep the filter: only applications that are locked.' },
      { re: 'SetProperty\\s*\\(\\s*\\w+\\s*=>\\s*\\w+\\.LockedBy\\s*,\\s*(\\w+\\s*=>\\s*)?(\\(\\s*\\w+\\s*\\?\\s*\\)\\s*)?(null|default)\\b', flags: '', msg: 'Set LockedBy to null.' },
      { re: 'SetProperty\\s*\\(\\s*\\w+\\s*=>\\s*\\w+\\.LockedAt\\s*,\\s*(\\w+\\s*=>\\s*)?(\\(\\s*\\w+\\s*\\?\\s*\\)\\s*)?(null|default)\\b', flags: '', msg: 'Set LockedAt to null.' }
    ],
    mustNot: [
      { re: '\\.To(List|Array)(Async)?\\s*\\(|\\bAsAsyncEnumerable\\s*\\(', flags: '', msg: 'That still loads every matching application into memory.' },
      { re: '\\bSaveChanges(Async)?\\s*\\(', flags: '', msg: 'SaveChanges sends one UPDATE per tracked row.' },
      { re: '\\bforeach\\b', flags: '', msg: 'No loop needed: one statement updates every matching row.' }
    ],
    hints: [
      'You never use what you load: you only change two columns on rows the Where clause already picks out.',
      'Keep the Where and replace ToListAsync, the loop and SaveChangesAsync with .ExecuteUpdateAsync(s => s.SetProperty(a => a.LockedBy, (string?)null).SetProperty(a => a.LockedAt, (DateTime?)null)).'
    ],
    solution: `// nightly: release application locks older than 2 hours
var cutoff = DateTime.UtcNow.AddHours(-2);
await db.Applications
    .Where(a => a.LockedBy != null && a.LockedAt < cutoff)
    .ExecuteUpdateAsync(s => s
        .SetProperty(a => a.LockedBy, (string?)null)
        .SetProperty(a => a.LockedAt, (DateTime?)null));`,
    alts: [
`var cutoff = DateTime.UtcNow.AddHours(-2);
await db.Applications
    .Where(a => a.LockedBy != null && a.LockedAt < cutoff)
    .ExecuteUpdateAsync(s =>
    {
        s.SetProperty(a => a.LockedBy, (string?)null);
        s.SetProperty(a => a.LockedAt, (DateTime?)null);
    });`
    ],
    why: 'The starting code brings 30,000 full rows over the network, snapshots each one for change tracking, then sends an UPDATE per row (batched, by default 42 to a round trip on SQL Server). ExecuteUpdateAsync turns the same Where into one UPDATE ... SET LockedBy = NULL, LockedAt = NULL WHERE ... that runs in the database, so nothing is loaded and the same rows end up with the same values. It skips the change tracker, so SaveChanges interceptors or audit hooks don\'t see it; and (string?)null avoids an ambiguous-call error that a bare null can cause.' },

  { id: 'sql-year-sargable', track: 'speed', sec: 'dataaccess', lang: 'sql',
    title: 'List the loans settled in one year',
    task: 'There is an index on SettledAt, but this reads all 40 million rows: SQL Server has to work out YEAR() for every row before it can compare. Return the same loans while letting the index go straight to that year.',
    code: `CREATE OR ALTER PROCEDURE dbo.usp_LoansSettledIn
    @Year int
AS
BEGIN
    -- 40 million rows; SettledAt is datetime2
    -- index IX_Loan_SettledAt (SettledAt) INCLUDE (Amount)
    SELECT LoanId, Amount, SettledAt
    FROM dbo.Loan
    WHERE YEAR(SettledAt) = @Year;
END`,
    must: [
      { re: 'SELECT\\s+LoanId', flags: 'i', msg: 'Keep the SELECT of the loan columns.' },
      { re: 'SettledAt\\s*>=', flags: 'i', msg: 'Compare the bare column with the start of the year: SettledAt >= ...' },
      { re: 'SettledAt\\s*<(?!=)', flags: 'i', msg: 'End with SettledAt < the start of the next year.' },
      { re: 'DATEFROMPARTS\\s*\\(\\s*@Year\\s*,\\s*0?1\\s*,\\s*0?1\\s*\\)|DATEADD\\s*\\(\\s*(year|yy|yyyy)\\s*,\\s*@Year\\s*-\\s*1900|CONCAT\\s*\\(\\s*@Year|CAST\\s*\\(\\s*@Year\\b|CONVERT\\s*\\([^)]*@Year', flags: 'i', msg: 'Start at 1 January of @Year, for example DATEFROMPARTS(@Year, 1, 1).' },
      { re: '@Year\\s*\\+\\s*1\\b|DATEADD\\s*\\(\\s*(year|yy|yyyy)\\s*,\\s*1\\s*,', flags: 'i', msg: 'Stop before 1 January of the following year.' }
    ],
    mustNot: [
      { re: 'WHERE[\\s\\S]*?\\b(YEAR|DATEPART|DATENAME|DATEDIFF|DATEADD|CAST|CONVERT|FORMAT|ISNULL|COALESCE|DATETRUNC)\\s*\\([^()]*\\bSettledAt\\b', flags: 'i', msg: 'A function around SettledAt has to be worked out for every row, so the index can\'t seek.' },
      { re: 'SettledAt\\s*<=|\\bBETWEEN\\b', flags: 'i', msg: 'An inclusive end either takes in midnight on 1 January of the next year or misses part of 31 December.' },
      { re: '23:59|\\b12\\s*,\\s*31\\b', flags: 'i', msg: 'Stopping on 31 December misses later times that day: datetime2 keeps fractions of a second.' }
    ],
    hints: [
      'An index on SettledAt is sorted by SettledAt, not by YEAR(SettledAt). Leave the column bare and move the work to the other side.',
      'WHERE SettledAt >= DATEFROMPARTS(@Year, 1, 1) AND SettledAt < DATEFROMPARTS(@Year + 1, 1, 1).'
    ],
    solution: `CREATE OR ALTER PROCEDURE dbo.usp_LoansSettledIn
    @Year int
AS
BEGIN
    -- 40 million rows; SettledAt is datetime2
    -- index IX_Loan_SettledAt (SettledAt) INCLUDE (Amount)
    SELECT LoanId, Amount, SettledAt
    FROM dbo.Loan
    WHERE SettledAt >= DATEFROMPARTS(@Year, 1, 1)
      AND SettledAt <  DATEFROMPARTS(@Year + 1, 1, 1);
END`,
    alts: [
`create or alter procedure dbo.usp_LoansSettledIn
    @Year int
as
begin
    declare @From date = datefromparts(@Year, 1, 1);
    select LoanId, Amount, SettledAt
    from dbo.Loan
    where SettledAt >= @From
      and SettledAt < dateadd(year, 1, @From);
end`
    ],
    why: 'Wrapping the column in YEAR() means SQL Server must read every row and compute the year before it can compare, so the index is scanned end to end. Microsoft\'s tuning guidance calls this non-SARGable: a function on the column in the predicate generally rules out an index seek. A half-open range on the bare column lets the index jump to 1 January and stop at the next 1 January. The rows are the same: YEAR(x) = @Year is true exactly when x is on or after 1 January of @Year and before 1 January of the next year, and NULLs are left out either way.' },

  { id: 'sql-cursor-to-set-update', track: 'speed', sec: 'refactor', lang: 'sql',
    title: 'Apply new interest rates after a rate review',
    task: 'After a review RateChange holds 80,000 rows, and this updates the loans one at a time: 80,000 separate UPDATE statements, each finding its loan again. Apply the same new rates in a single statement.',
    code: `-- RateChange: one row per LoanId (its primary key)
DECLARE @LoanId int, @Rate decimal(6, 4);
DECLARE c CURSOR FOR
    SELECT LoanId, NewRate FROM dbo.RateChange;
OPEN c;
FETCH NEXT FROM c INTO @LoanId, @Rate;
WHILE @@FETCH_STATUS = 0
BEGIN
    UPDATE dbo.Loan SET InterestRate = @Rate
    WHERE LoanId = @LoanId;
    FETCH NEXT FROM c INTO @LoanId, @Rate;
END
CLOSE c; DEALLOCATE c;`,
    must: [
      { re: '\\bUPDATE\\b', flags: 'i', msg: 'Keep updating dbo.Loan.' },
      { re: '\\bRateChange\\b', flags: 'i', msg: 'Keep taking the new rates from dbo.RateChange.' },
      { re: 'InterestRate\\s*=\\s*(\\w+\\.)?NewRate\\b|InterestRate\\s*=\\s*\\(\\s*SELECT\\b', flags: 'i', msg: 'Set InterestRate from RateChange.NewRate.' },
      { re: '\\b(ON|WHERE|AND)\\s+(\\w+\\.)?LoanId\\s*=\\s*(\\w+\\.)+LoanId\\b', flags: 'i', msg: 'Match each loan to its own RateChange row on LoanId.' }
    ],
    mustNot: [
      { re: '\\bCURSOR\\b', flags: 'i', msg: 'A cursor still handles one row per pass.' },
      { re: '\\bFETCH\\b|\\bWHILE\\b', flags: 'i', msg: 'A loop still sends one UPDATE per loan.' },
      { re: '\\b(\\w+)\\.LoanId\\s*=\\s*\\1\\.LoanId\\b', flags: 'i', msg: 'That compares a table\'s LoanId with itself, so every loan matches every rate.' }
    ],
    hints: [
      'SQL works on whole sets of rows. You can describe "every loan that has a RateChange row" in one UPDATE.',
      'UPDATE l SET InterestRate = rc.NewRate FROM dbo.Loan AS l JOIN dbo.RateChange AS rc ON rc.LoanId = l.LoanId;'
    ],
    solution: `-- RateChange: one row per LoanId (its primary key)
UPDATE l
SET InterestRate = rc.NewRate
FROM dbo.Loan AS l
JOIN dbo.RateChange AS rc ON rc.LoanId = l.LoanId;`,
    alts: [
`MERGE dbo.Loan AS l
USING dbo.RateChange AS rc ON rc.LoanId = l.LoanId
WHEN MATCHED THEN
    UPDATE SET InterestRate = rc.NewRate;`,
`UPDATE dbo.Loan
SET InterestRate = (SELECT rc.NewRate FROM dbo.RateChange AS rc
                    WHERE rc.LoanId = Loan.LoanId)
WHERE EXISTS (SELECT 1 FROM dbo.RateChange AS rc
              WHERE rc.LoanId = Loan.LoanId);`
    ],
    why: 'The cursor runs 80,000 UPDATE statements, and each one has to be started, find its loan through the index and write its own log record. One UPDATE with a join lets SQL Server match the two tables in a single pass and pick the best join for the size. Each loan gets the same new rate, because RateChange has one row per LoanId; with duplicates, UPDATE ... FROM picks one of them, and the Learn page for UPDATE calls that result undefined. A trigger on dbo.Loan now fires once for all the rows, so it must handle sets.' },

  { id: 'vb-redim-preserve-loop', track: 'speed', sec: 'vb', lang: 'vb',
    title: 'List the references of the active loans',
    task: 'With 50,000 loans this takes seconds: every ReDim Preserve makes a new array one slot bigger and copies everything found so far into it. Return the same array without copying it on every match.',
    code: `Function ActiveRefs(loans As List(Of Loan)) As String()
    Dim refs(-1) As String
    For Each loan In loans
        If loan.IsActive Then
            ReDim Preserve refs(refs.Length)
            refs(refs.Length - 1) = loan.Ref
        End If
    Next
    Return refs
End Function`,
    must: [
      { re: '\\bIsActive\\b', flags: 'i', msg: 'Keep only the active loans.' },
      { re: '\\.Ref\\b', flags: 'i', msg: 'Keep collecting each loan\'s Ref.' },
      { re: '\\)\\s*As\\s+String\\s*\\(\\s*\\)', flags: 'i', msg: 'Keep returning a String() array: the callers expect one.' },
      { re: '\\.ToArray\\s*\\(|\\.Count\\b', flags: 'i', msg: 'Make the array once at the end, or size it once from a count.' }
    ],
    mustNot: [
      { re: '\\bReDim\\s+Preserve\\b', flags: 'i', msg: 'ReDim Preserve makes a new array and copies the old one into it.' },
      { re: '\\bArray\\.Resize\\b', flags: 'i', msg: 'Array.Resize also copies the whole array every time.' },
      { re: '\\bArrayList\\b', flags: 'i', msg: 'Use the typed List(Of String) instead of the old ArrayList.' }
    ],
    hints: [
      'An array can\'t grow. "Growing" it means making a new one and copying, and here that happens on every match.',
      'Collect into a List(Of String) with .Add (it grows by doubling, so copies are rare) and Return refs.ToArray() at the end.'
    ],
    solution: `Function ActiveRefs(loans As List(Of Loan)) As String()
    Dim refs As New List(Of String)
    For Each loan In loans
        If loan.IsActive Then
            refs.Add(loan.Ref)
        End If
    Next
    Return refs.ToArray()
End Function`,
    alts: [
`Function ActiveRefs(loans As List(Of Loan)) As String()
    Return loans.Where(Function(l) l.IsActive).
                 Select(Function(l) l.Ref).ToArray()
End Function`,
`Function ActiveRefs(loans As List(Of Loan)) As String()
    Dim n = loans.Where(Function(l) l.IsActive).Count()
    Dim refs(n - 1) As String
    Dim i = 0
    For Each loan In loans
        If loan.IsActive Then
            refs(i) = loan.Ref
            i += 1
        End If
    Next
    Return refs
End Function`
    ],
    why: 'ReDim Preserve can\'t stretch an array: it allocates a new one and copies every element across. Doing that on each match copies 1 + 2 + ... + n items, so 40,000 active loans means about 800 million copies. List(Of String) doubles its space when it fills, so the total copying stays around n, and ToArray() makes the final array once. The result is the same refs in the same order.' },
];
