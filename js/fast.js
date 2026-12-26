// "Which is cheaper?" pairs for the study tools. Both versions give the same result; one does less work.
// FAST = [{ id, sec (chapter id), lang, title, a, b, answer ('a' | 'b'), why }]
// Keep ids stable: solved pairs are stored by id in localStorage dfg.fast.
const FAST = window.FAST = [
  { id: 'concat-loop', sec: 'strings', lang: 'cs', title: 'Join 10,000 account numbers with commas',
    a:
`var sb = new StringBuilder();
foreach (var n in numbers)
    sb.Append(n).Append(',');
return sb.ToString();`,
    b:
`var s = "";
foreach (var n in numbers)
    s += n + ",";
return s;`,
    answer: 'a',
    why: 'Strings never change, so every += builds a brand-new string and copies everything so far into it. With 10,000 items that is millions of characters copied. StringBuilder appends into a buffer that grows as needed and makes the string once at the end. (string.Join(",", numbers) is shorter still, but drops the trailing comma.)' },

  { id: 'count-vs-any', sec: 'linq', lang: 'cs', title: 'Check whether any loan is overdue',
    a:
`bool late = loans
    .Where(l => l.DueDate < today)
    .Count() > 0;`,
    b:
`bool late = loans
    .Any(l => l.DueDate < today);`,
    answer: 'b',
    why: 'Count() has to walk every loan to get the total, even when the very first one is overdue. Any() stops at the first match. On a database query, Any() becomes EXISTS, which also lets SQL Server stop early.' },

  { id: 'filter-in-sql', sec: 'efcore', lang: 'cs', title: 'Load the open loans',
    a:
`var all = await db.Loans.ToListAsync();
var open = all
    .Where(l => l.Status == "Open")
    .ToList();`,
    b:
`var open = await db.Loans
    .Where(l => l.Status == "Open")
    .ToListAsync();`,
    answer: 'b',
    why: 'Version A pulls every loan row over the network and builds an object for each, then throws most of them away in memory. Version B puts the Where into the SQL, so only the open loans leave the database and an index on Status can be used. One catch: SQL Server usually ignores letter case when comparing text and C# does not, so the two match only if Status is stored consistently.' },

  { id: 'list-vs-hashset', sec: 'perf', lang: 'cs', title: 'Keep only the rows whose id is on a list of 50,000 ids',
    a:
`var wanted = new HashSet<int>(ids);
var keep = rows
    .Where(r => wanted.Contains(r.Id))
    .ToList();`,
    b:
`var wanted = new List<int>(ids);
var keep = rows
    .Where(r => wanted.Contains(r.Id))
    .ToList();`,
    answer: 'a',
    why: 'List.Contains checks the items one by one, up to 50,000 checks for every row. HashSet.Contains jumps straight to the right bucket using the hash, so each check takes about the same short time however big the set is. Building the set once costs far less than the scans it saves.' },

  { id: 'await-whenall', sec: 'async', lang: 'cs', title: 'Get the rate and the fees, which do not depend on each other',
    a:
`var rateTask = _rates.GetAsync(id);
var feesTask = _fees.GetAsync(id);
await Task.WhenAll(rateTask, feesTask);
var rate = rateTask.Result;
var fees = feesTask.Result;`,
    b:
`var rate = await _rates.GetAsync(id);
var fees = await _fees.GetAsync(id);`,
    answer: 'a',
    why: 'In B the fees call does not start until the rate call has finished, so the wait is the two times added together. A starts both first, so the wait is roughly the slower of the two. .Result is safe there because both tasks have already finished. Only do this when the calls really are independent and safe to run at the same time; one EF Core DbContext, for example, cannot run two queries at once.' },

  { id: 'httpclient-per-call', sec: 'httpapi', lang: 'cs', title: 'Call the rates service on every request',
    a:
`using var http = new HttpClient();
return await http.GetStringAsync(url);`,
    b:
`var http = _factory.CreateClient("rates");
return await http.GetStringAsync(url);`,
    answer: 'b',
    why: 'A new HttpClient opens a new connection every time, with a fresh TCP and TLS handshake, and disposing it leaves the old socket waiting to close. Under load that can run the server out of sockets. IHttpClientFactory hands out clients that share pooled handlers, so connections are reused.' },

  { id: 'insert-loop-vs-bulk', sec: 'bulk', lang: 'cs', title: 'Load 100,000 rows from a file into a staging table',
    a:
`foreach (var r in rows)
{
    cmd.Parameters["@Ref"].Value = r.Ref;
    cmd.Parameters["@Amt"].Value = r.Amount;
    await cmd.ExecuteNonQueryAsync();
}`,
    b:
`using var bulk = new SqlBulkCopy(conn);
bulk.DestinationTableName = "dbo.Staging";
await bulk.WriteToServerAsync(table);`,
    answer: 'b',
    why: 'A makes 100,000 round trips to the server, and each INSERT is logged and committed on its own. SqlBulkCopy streams all the rows in one bulk-load operation, which is usually many times faster for big loads. By default it skips triggers and check constraints, which is fine for a plain staging table.' },

  { id: 'parse-vs-tryparse', sec: 'exceptions', lang: 'cs', title: 'Count the lines in an import that are not valid numbers (many are not)',
    a:
`foreach (var s in lines)
{
    if (!int.TryParse(s, out _)) bad++;
}`,
    b:
`foreach (var s in lines)
{
    try { int.Parse(s); }
    catch (FormatException) { bad++; }
    catch (OverflowException) { bad++; }
}`,
    answer: 'a',
    why: 'Throwing an exception is slow: the runtime builds the exception object, captures a stack trace and searches for a handler. When bad input is normal, TryParse reports it with a simple true or false and no exception at all.' },

  { id: 'regex-in-loop', sec: 'regex', lang: 'cs', title: 'Count the lines that are a 4-digit year',
    a:
`static readonly Regex Year = new(@"^\\d{4}$");

foreach (var s in lines)
    if (Year.IsMatch(s))
        n++;`,
    b:
`foreach (var s in lines)
    if (new Regex(@"^\\d{4}$").IsMatch(s))
        n++;`,
    answer: 'a',
    why: 'new Regex(...) parses the pattern and builds a matcher each time, and constructor calls do not use the Regex cache that the static Regex.IsMatch methods do. One static readonly Regex is built once and reused. A [GeneratedRegex] does that work at compile time.' }
];
