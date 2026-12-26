// "Fill the blank" cards for the study tools. Each snippet has exactly one ___ where a single keyword or short token is missing; the title says what the code must do.
// The typed answer is checked against answers (exact token; VB is matched case-insensitively). C# and VB were checked by running the filled-in code and a copy without the answer (dotnet run, .NET 11 SDK); EF Core and T-SQL against Microsoft Learn.
// BLANKS = [{ id, sec (chapter id), lang ('cs' | 'vb' | 'sql'), title, code, answers[], hint, why }]
// Keep ids stable: solved blanks are stored by id in localStorage dfg.blanks.
const BLANKS = window.BLANKS = [
  { id: 'await-in-try', sec: 'async', lang: 'cs', title: 'Wait for the save so a failure lands in the catch',
    code:
`public async Task SaveAsync(Loan loan)
{
    try
    {
        ___ _repo.SaveAsync(loan);
    }
    catch (IOException ex) { _log.LogError(ex, "Save failed"); }
}`,
    answers: ['await'],
    hint: 'The call hands back a Task. What makes this method pause until that Task is finished?',
    why: 'Without await the method only starts the save and walks out of the try, so when the write fails a moment later the error stays inside the Task and the catch never runs. await waits for the save and rethrows its error right here.' },

  { id: 'decimal-fee', sec: 'money', lang: 'cs', title: 'Store fee amounts so the cents add up exactly',
    code:
`var fees = new[]
{
    new Fee("Search", 0.10m), new Fee("Title", 0.20m)
};
Console.WriteLine(fees.Sum(f => f.Amount) == 0.30m); // True

record Fee(string Name, ___ Amount);`,
    answers: ['decimal', 'Decimal'],
    hint: 'Pick the number type that stores base-10 digits, not binary fractions.',
    why: 'double stores binary fractions, so 0.10 + 0.20 comes out a hair off 0.30 and statement totals drift by a cent. decimal stores base-10 digits, so money adds up exactly.' },

  { id: 'ordinal-ignore-case', sec: 'strings', lang: 'cs', title: 'Compare status codes ignoring case, with no culture rules',
    code:
`static bool IsVerified(string status) =>
    string.Equals(status, "VERIFIED",
        StringComparison.___);

// True on every machine, Turkish settings included
Console.WriteLine(IsVerified("verified"));`,
    answers: ['OrdinalIgnoreCase'],
    hint: 'Two ideas in one name: compare raw characters, and let case not matter.',
    why: 'Culture-aware comparisons follow the user’s language. Under Turkish settings the upper case of i is İ, so "verified" and "VERIFIED" stop matching and a verified loan looks unverified. OrdinalIgnoreCase compares the raw characters and folds case without culture rules.' },

  { id: 'is-not-null', sec: 'language', lang: 'cs', title: 'Only email the broker when the loan has one',
    code:
`void NotifyBroker(Loan loan)
{
    if (loan.Broker is ___ null)
        _mail.Send(loan.Broker.Email, "Loan approved");
}`,
    answers: ['not'],
    hint: 'Pattern matching has its own way to say the opposite of "is null".',
    why: 'is not null checks for a real object and cannot be fooled by an overloaded != operator. Leave the word out and the email is sent only when there is no broker, which then crashes on loan.Broker.Email.' },

  { id: 'nameof-param', sec: 'validation', lang: 'cs', title: 'Name the bad argument in a way that survives a rename',
    code:
`public void Approve(Loan loan, decimal amount)
{
    if (amount <= 0)
        throw new ArgumentOutOfRangeException(
            ___(amount), amount, "Must be above zero.");
    loan.Approve(amount);
}`,
    answers: ['nameof'],
    hint: 'Let the compiler produce the string instead of typing "amount" by hand.',
    why: 'A hand-typed "amount" goes stale when someone renames the parameter, and the error then points at a name that no longer exists. nameof(amount) is checked by the compiler and renamed along with the code.' },

  { id: 'required-member', sec: 'domain', lang: 'cs', title: 'Refuse to build a Loan without a loan number',
    code:
`var loan = new Loan { Number = "LN-1001", Amount = 250_000m };
// new Loan { Amount = 250_000m } is now a build error

public class Loan
{
    public ___ string Number { get; init; }
    public decimal Amount { get; init; }
}`,
    answers: ['required'],
    hint: 'A C# 11 modifier the compiler enforces at every object initializer.',
    why: 'Without it the compiler accepts new Loan { Amount = ... } and Number stays null until a save or a report trips over it. required turns a forgotten loan number into a build error (CS9035).' },

  { id: 'interlocked-increment', sec: 'concurrency', lang: 'cs', title: 'Count finished loans correctly from many threads',
    code:
`int processed = 0;
Parallel.For(0, 10_000, _ =>
{
    // ... process one loan ...
    Interlocked.___(ref processed);
});
Console.WriteLine(processed); // always 10000`,
    answers: ['Increment'],
    hint: 'One atomic call that adds one.',
    why: 'processed++ is read, add, write. Two threads can read the same value and one update is lost, so the count comes up short (a test run of a million ++ ended far short of a million). Interlocked.Increment does all three as one step.' },

  { id: 'yield-return', sec: 'streams', lang: 'cs', title: 'Hand back file rows one at a time, not as one big list',
    code:
`static IEnumerable<string> ReadRows(string path)
{
    using var reader = new StreamReader(path);
    string? line;
    while ((line = reader.ReadLine()) != null)
        ___ return line;
}`,
    answers: ['yield'],
    hint: 'One keyword turns this method into an iterator.',
    why: 'yield return hands each row to the caller as soon as it is read, so a 2 GB import file never sits in memory at once. Without it you would have to fill a List first, and that list holds every row.' },

  { id: 'asnotracking-report', sec: 'efcore', lang: 'cs', title: 'Load settled loans for a read-only report, no change tracking',
    code:
`var settled = await db.Loans
    .___()
    .Where(l => l.Status == "Settled")
    .OrderBy(l => l.SettledOn)
    .ToListAsync(ct);`,
    answers: ['AsNoTracking', 'AsNoTrackingWithIdentityResolution'],
    hint: 'Nobody will call SaveChanges on these rows.',
    why: 'By default EF Core records every loaded row in its change tracker so SaveChanges can spot edits. For a report that is wasted memory and CPU. AsNoTracking skips that bookkeeping.' },

  { id: 'stopping-token', sec: 'jobs', lang: 'cs', title: 'Let the job stop at once when the app shuts down',
    code:
`protected override async Task ExecuteAsync(
    CancellationToken stoppingToken)
{
    while (!stoppingToken.IsCancellationRequested)
    {
        await _queue.ProcessNextAsync(stoppingToken);
        await Task.Delay(TimeSpan.FromSeconds(30), ___);
    }
}`,
    answers: ['stoppingToken'],
    hint: 'The wait needs to hear about the shutdown too.',
    why: 'Without the token Task.Delay keeps sleeping for the rest of its 30 seconds after shutdown starts, so stopping can take up to 30 seconds and a deploy can hit the host’s shutdown timeout. With the token the delay ends at once.' },

  { id: 'static-lambda', sec: 'perf', lang: 'cs', title: 'Make the compiler reject a lambda that captures a variable',
    code:
`var loans = await _repo.GetOpenLoansAsync();

// Fixed threshold: no captured locals, no closure object
var big = loans.Where(___ l => l.Amount > 500_000m)
               .ToList();`,
    answers: ['static'],
    hint: 'The same keyword you put on a method that uses no instance state.',
    why: 'A lambda that captures a local makes the compiler allocate a closure object. A static lambda may not capture anything, so a later edit that sneaks in a local (and the allocation) fails the build with CS8820.' },

  { id: 'use-exception-handler', sec: 'middleware', lang: 'cs', title: 'Send unhandled errors to the /error page outside Development',
    code:
`var app = builder.Build();

if (!app.Environment.IsDevelopment())
    app.___("/error");

app.Map("/error", () => Results.Problem());
app.MapControllers();`,
    answers: ['UseExceptionHandler'],
    hint: 'A Use... middleware that catches what the endpoints throw.',
    why: 'Without it a crash in production comes back as a bare 500 with no body the client can read. UseExceptionHandler catches the exception, logs it and re-runs the request on /error, so the caller gets a clean application/problem+json reply.' },

  { id: 'options-monitor', sec: 'config', lang: 'cs', title: 'Read SMTP settings that reload, from a singleton service',
    code:
`builder.Services.Configure<SmtpOptions>(
    builder.Configuration.GetSection("Smtp"));
builder.Services.AddSingleton<MailSender>();

public sealed class MailSender(___<SmtpOptions> options)
{
    public string Host => options.CurrentValue.Host;
}`,
    answers: ['IOptionsMonitor'],
    hint: 'IOptions never reloads, and IOptionsSnapshot is scoped.',
    why: 'IOptions<T> reads the settings once, so a changed appsettings.json is ignored until restart. IOptionsSnapshot<T> reloads but is scoped and cannot go into a singleton. IOptionsMonitor<T> is a singleton and CurrentValue always holds the latest values.' },

  { id: 'obsolete-attr', sec: 'refactor', lang: 'cs', title: 'Warn every caller that the old method is on its way out',
    code:
`public static class RepaymentCalc
{
    [___("Use Calculate(LoanTerms) instead.")]
    public static decimal CalcRepay(decimal amt, int n, double r)
        => Calculate(new LoanTerms(amt, n, (decimal)r));

    public static decimal Calculate(LoanTerms terms) => /* ... */ 0m;
}`,
    answers: ['Obsolete', 'ObsoleteAttribute'],
    hint: 'An attribute that makes the compiler print your message at every call site.',
    why: 'Each remaining call becomes a build warning (CS0618) with your message, so callers find out while compiling instead of after the old method is deleted. Pass true as a second argument to make it an error once nothing should call it.' },

  { id: 'vb-andalso', sec: 'vb', lang: 'vb', title: 'Pay commission to an active broker, and skip a missing one',
    code:
`Dim broker As Broker = loan.Broker
If broker IsNot Nothing ___ broker.IsActive Then
    PayCommission(broker, loan.Amount)
End If`,
    answers: ['AndAlso'],
    hint: 'VB’s plain And checks both sides every time.',
    why: 'And always evaluates both sides, so when broker is Nothing it still reads broker.IsActive and throws NullReferenceException. AndAlso stops as soon as the left side is False.' },

  { id: 'vb-using', sec: 'memory', lang: 'vb', title: 'Release the file even if reading it throws',
    code:
`Function FirstLine(path As String) As String
    ___ reader As New StreamReader(path)
        Return reader.ReadLine()
    End Using
End Function`,
    answers: ['Using'],
    hint: 'A block statement that calls Dispose for you on the way out.',
    why: 'Using calls Dispose when the block ends, even after Return or an exception, so the file handle is released at once. Without it the file stays open until the garbage collector gets round to it, and moving, deleting or overwriting it fails with "file in use".' },

  { id: 'vb-throw', sec: 'exceptions', lang: 'vb', title: 'Log the failed save, then rethrow with the original stack trace',
    code:
`Try
    repo.Save(loan)
Catch ex As IOException
    log.Error(ex, "Save failed for loan " & loan.Id)
    ___
End Try`,
    answers: ['Throw'],
    hint: 'Do not name the exception again.',
    why: 'A bare Throw rethrows the same exception with its stack trace intact, so the log further up still shows the line in repo.Save that failed. Throw ex restarts the trace at this Catch and that line is lost.' },

  { id: 'vb-ispostback', sec: 'webforms', lang: 'vb', title: 'Fill the broker dropdown on first load only, not on every postback',
    code:
`Protected Sub Page_Load(sender As Object, e As EventArgs) _
        Handles Me.Load
    If Not ___ Then
        ddlBroker.DataSource = BrokerService.GetActive()
        ddlBroker.DataBind()
    End If
End Sub`,
    answers: ['IsPostBack', 'Page.IsPostBack', 'Me.IsPostBack'],
    hint: 'The Page knows whether this request came from its own form.',
    why: 'Page_Load runs on every request, postbacks included. Rebinding the dropdown on a postback throws away the broker the user just picked, so the save stores the first item instead.' },

  { id: 'scope-identity', sec: 'dataaccess', lang: 'sql', title: 'Return the id of the loan this INSERT just created',
    code:
`CREATE PROCEDURE dbo.Usp_Loan_Insert
    @BrokerId int, @Amount decimal(18,2), @LoanId int OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.Loan (BrokerId, Amount)
    VALUES (@BrokerId, @Amount);
    SET @LoanId = ___();
END`,
    answers: ['SCOPE_IDENTITY'],
    hint: 'Not @@IDENTITY: an audit trigger could change that one.',
    why: '@@IDENTITY returns the last id made anywhere in the session, so if an audit trigger inserts into an audit table with its own identity column you get the audit row’s id and link fees to the wrong loan. SCOPE_IDENTITY() returns the id from this procedure’s own INSERT.' },

  { id: 'sp-executesql', sec: 'sqlsafety', lang: 'sql', title: 'Run the dynamic search with the broker id as a real parameter',
    code:
`DECLARE @sql nvarchar(max) = N'
    SELECT LoanId, Amount
    FROM dbo.Loan
    WHERE BrokerId = @BrokerId';

EXEC ___ @sql,
    N'@BrokerId int',
    @BrokerId = @BrokerId;`,
    answers: ['sp_executesql', 'sys.sp_executesql'],
    hint: 'EXEC(@sql) cannot take parameters; a system procedure can.',
    why: 'sp_executesql passes @BrokerId as a typed parameter, so its value is never read as SQL, and the plan is reused across broker ids. Gluing the value into the string and running EXEC(@sql) opens the door to SQL injection and can compile a new plan for each broker id.' },

  { id: 'audit-user-fallback', sec: 'audit', lang: 'cs', title: 'Stamp each audit row with the user, or "system" for a background job',
    code:
`public sealed class AuditStamp(IHttpContextAccessor http)
{
    // a background job has no request, so no user
    public string ChangedBy =>
        http.HttpContext?.User.Identity?.Name ___ "system";
}`,
    answers: ['??'],
    hint: 'With no request the ?. chain ends in null. Which operator swaps a null for a fallback value?',
    why: 'A nightly job has no HttpContext, so the ?. chain gives null. Without a fallback the audit row says nobody made the change, or the insert fails on a NOT NULL ChangedBy column and the whole save rolls back. ?? puts "system" in its place.' },

  { id: 'keyed-service-attr', sec: 'diadv', lang: 'cs', title: 'Always give the high-value review the full valuer, never the desktop one',
    code:
`services.AddKeyedScoped<IValuer, DesktopValuer>("desktop");
services.AddKeyedScoped<IValuer, FullValuer>("full");

public sealed class HighValueReview(
    [___("full")] IValuer valuer)
{
    public string Order(int loanId) => valuer.Order(loanId);
}`,
    answers: ['FromKeyedServices', 'FromKeyedServicesAttribute'],
    hint: 'Put an attribute on the constructor parameter that tells the container which registration key to use.',
    why: 'Both valuers are registered only under keys, so a plain IValuer parameter matches nothing and the container throws "Unable to resolve service for type IValuer" when it builds HighValueReview. The attribute names the key, so a $2m loan always gets the full valuation.' },

  { id: 'nuget-audit-all', sec: 'deps', lang: 'cs', title: 'Warn about known holes in the packages Lending.Pdf pulls in, too',
    code:
`#:property TargetFramework=net8.0
#:property NuGetAuditMode=___
#:package Lending.Pdf@3.2.0

// Lending.Pdf brings in ImageKit.Core, which you never listed
var statement = new Lending.Pdf.Statement("loan-1001.pdf");
statement.Save();`,
    answers: ['all'],
    hint: 'NuGet can check only the packages you listed yourself, or the whole tree underneath them.',
    why: 'A project that targets net8.0 audits only direct packages by default, so a high-severity advisory in ImageKit.Core never shows a warning and ships inside the statement tool. all checks every package in the tree. From net10.0 it is already the default.' },

  { id: 'csv-utf8-bom', sec: 'exports', lang: 'cs', title: 'Start the CSV with a BOM so Excel shows names like Nguyễn correctly',
    code:
`app.MapGet("/exports/loans.csv", (ILoanExport export) =>
    Results.Stream(async body =>
    {
        await using var writer = new StreamWriter(
            body, new UTF8Encoding(___), leaveOpen: true);
        await writer.WriteLineAsync("LoanId,Applicant,Amount");
        await foreach (var row in export.RowsAsync())
            await writer.WriteLineAsync(row);
    }, "text/csv; charset=utf-8", "loans.csv"));`,
    answers: ['true', 'encoderShouldEmitUTF8Identifier: true'],
    hint: 'UTF8Encoding’s first constructor argument decides whether the byte order mark is written.',
    why: 'Excel opens a CSV with no byte order mark in the PC’s old code page, so Nguyễn turns into garbled characters in the broker’s spreadsheet. new UTF8Encoding(true) writes the three BOM bytes EF BB BF first; new UTF8Encoding() leaves them out.' },

  { id: 'unique-broker-ref', sec: 'idem', lang: 'sql', title: 'Let the database refuse a second application for one broker reference',
    code:
`-- a double-click or a client retry can't add a second copy
ALTER TABLE dbo.Applications
    ADD CONSTRAINT UQ_Applications_Broker_ExternalRef
    ___ (BrokerId, ExternalRef);`,
    answers: ['UNIQUE', 'UNIQUE NONCLUSTERED'],
    hint: 'The constraint name starts with UQ. Which kind of constraint lets no two rows share these values?',
    why: 'Two identical submits can both pass a "does it exist yet?" check in the app before either one inserts. With the constraint, the second INSERT fails with error 2627, so the broker never gets two applications for one deal, and the procedure can catch that error and return the first row.' },

  { id: 'is-success-status', sec: 'httpapi', lang: 'cs', title: 'Keep the provider’s error text when a valuation call fails',
    code:
`using var response = await http.GetAsync($"orders/{orderId}", ct);
if (response.StatusCode == HttpStatusCode.NotFound) return null;
if (!response.___)
{
    string body = await response.Content.ReadAsStringAsync(ct);
    throw new ProviderException(response.StatusCode, body);
}
return await response.Content.ReadFromJsonAsync<Order>(ct);`,
    answers: ['IsSuccessStatusCode'],
    hint: 'A bool property on the response that is true for any 2xx status.',
    why: 'EnsureSuccessStatusCode would throw with only "422 Unprocessable Entity" and throw away the body that says "Address not found". Checking IsSuccessStatusCode first lets you read the body and put the reason in the exception, so the broker can fix the application in a minute.' },

  { id: 'vb-dtd-prohibit', sec: 'xslt', lang: 'vb', title: 'Refuse a valuation reply that carries a DOCTYPE',
    code:
`Private ReadOnly InboundSettings As New XmlReaderSettings With {
    .DtdProcessing = DtdProcessing.___,
    .XmlResolver = Nothing
}

Using reader = XmlReader.Create(responseStream, InboundSettings)
    doc.Load(reader)
End Using`,
    answers: ['Prohibit'],
    hint: 'Pick the DtdProcessing value that throws as soon as the reader meets a DOCTYPE.',
    why: 'A DOCTYPE can declare entities that point at files on the server (XXE) or that expand into gigabytes of text. Prohibit makes XmlReader throw an XmlException at the DOCTYPE, so the reply is rejected before anything is expanded. Parse would expand the entities into the document.' },

  { id: 'env-exit-recovery', sec: 'winsvc', lang: 'cs', title: 'End with an error code so Windows recovery restarts the service',
    code:
`protected override async Task ExecuteAsync(CancellationToken ct)
{
    try { await PollLoopAsync(ct); }
    catch (Exception ex) when (!ct.IsCancellationRequested)
    {
        log.LogCritical(ex, "Sender failed; exiting for recovery");
        Environment.___(1);   // non-zero: recovery restarts it
    }
}`,
    answers: ['Exit'],
    hint: 'A static Environment method that ends the process at once and hands Windows a return code.',
    why: 'Up to .NET 10, an exception that ends ExecuteAsync stops the host cleanly with exit code 0. Windows sees a normal stop, the restart-on-failure actions never run, and valuations stop at 2 am until someone notices. Environment.Exit(1) ends the process with a failure code, so recovery restarts it.' },

  { id: 'tvp-structured', sec: 'bulk', lang: 'cs', title: 'Send 2,000 repayment rows to the procedure in one call',
    code:
`using var cmd = new SqlCommand("dbo.usp_Repayment_Import", conn)
{
    CommandType = CommandType.StoredProcedure
};
var p = cmd.Parameters.Add("@Rows", SqlDbType.___);
p.TypeName = "dbo.RepaymentRow";
p.Value = table;   // DataTable, columns in the type's order
await cmd.ExecuteNonQueryAsync(ct);`,
    answers: ['Structured'],
    hint: 'The SqlDbType member for a table-valued parameter; it goes with TypeName.',
    why: 'Structured marks the parameter as a table-valued parameter, so the whole DataTable goes over in one round trip and one set-based INSERT. With any other SqlDbType, SqlClient tries to convert the DataTable to that type and throws an InvalidCastException ("Failed to convert parameter value from a DataTable to …") before the procedure runs. The fallback of one call per row costs a round trip and a commit for each of the 2,000 rows.' },
];
