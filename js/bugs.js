// "Spot the bug" cards for the study tools. Each snippet has exactly one wrong line; the title says what the code is meant to do.
// C# and VB behaviour was checked by running a buggy and a fixed copy (dotnet run, .NET 11 SDK); SqlClient, EF Core and T-SQL against Microsoft Learn.
// BUGS = [{ id, sec (chapter id), lang ('cs' | 'vb' | 'sql'), title, code, bug (1-based line), fix, why }]
// Keep ids stable: solved bugs are stored by id in localStorage dfg.bugs.
const BUGS = window.BUGS = [
  { id: 'missing-await', sec: 'async', lang: 'cs', title: 'Save the note, and tell the user if saving failed',
    code:
`public async Task OnSaveClicked()
{
    try
    {
        _notes.SaveAsync(_draft);
        _toast.Show("Saved");
    }
    catch (IOException ex)
    {
        _toast.Show($"Could not save: {ex.Message}");
    }
}`,
    bug: 5,
    fix: `        await _notes.SaveAsync(_draft);`,
    why: 'Without await the call only starts the save and hands back a Task, so "Saved" shows before anything is written. When the save then fails, the error stays inside that Task and the catch never runs. await waits for the save and rethrows its error inside the try.' },

  { id: 'throw-ex', sec: 'exceptions', lang: 'cs', title: 'Log a failed load, then let the error carry on up',
    code:
`public Loan Load(int id)
{
    try
    {
        return _repo.Get(id);
    }
    catch (Exception ex)
    {
        _logger.LogError(ex, "Loading loan {Id} failed", id);
        throw ex;
    }
}`,
    bug: 10,
    fix: `        throw;`,
    why: 'throw ex; restarts the stack trace at this line, so the log further up no longer shows that the error came from _repo.Get. A bare throw; rethrows the same exception with its original trace.' },

  { id: 'fees-double', sec: 'money', lang: 'cs', title: 'Add up the fees from the fee schedule for the statement',
    code:
`using System.Globalization;

string[] rows =
{
    "Valuation,220.10", "Settlement,150.20", "Search,30.30"
};
var total = rows.Sum(r =>
    double.Parse(r.Split(',')[1], CultureInfo.InvariantCulture));
Console.WriteLine($"Fees due: {total}");`,
    bug: 8,
    fix: `    decimal.Parse(r.Split(',')[1], CultureInfo.InvariantCulture));`,
    why: 'double stores binary fractions, so the cents are slightly off and the statement prints 400.59999999999997. Formatting with {total:F2} only hides it: the total is still wrong for comparisons and later sums. decimal stores base-10 digits, so the same sum is exactly 400.60.' },

  { id: 'sql-concat', sec: 'sqlsafety', lang: 'cs', title: 'Find a loan by the surname typed into the search box',
    code:
`public Loan? FindBySurname(string surname)
{
    using var conn = new SqlConnection(_connectionString);
    using var cmd = conn.CreateCommand();
    cmd.CommandText =
        "SELECT Id FROM Loan WHERE Surname = '" + surname + "'";
    conn.Open();
    using var reader = cmd.ExecuteReader();
    return reader.Read() ? Map(reader) : null;
}`,
    bug: 6,
    fix: `        "SELECT Id FROM Loan WHERE Surname = @surname";
    cmd.Parameters.Add("@surname", SqlDbType.NVarChar, 100).Value = surname;`,
    why: 'The typed text becomes part of the SQL. A surname like x\' OR \'1\'=\'1 changes the query, and worse input can delete data. A parameter is sent as a value, never run as SQL, and a name like O\'Brien stops breaking the query too.' },

  { id: 'remove-in-foreach', sec: 'linq', lang: 'cs', title: 'Drop the paid-off loans from the list',
    code:
`var loans = new List<Loan>
{
    new(1, 0m), new(2, 1500m), new(3, 0m)
};
foreach (var loan in loans)
{
    if (loan.Balance == 0m)
        loans.Remove(loan);
}
Console.WriteLine($"{loans.Count} open loans");

record Loan(int Id, decimal Balance);`,
    bug: 5,
    fix: `foreach (var loan in loans.ToList())`,
    why: 'A List notices it was changed while a foreach walks it and throws InvalidOperationException on the next step. The Remove line is fine on its own: the problem is changing the very list the loop walks. Looping over a copy (ToList) lets you remove from the original safely. loans.RemoveAll(l => l.Balance == 0m) does it in one call.' },

  { id: 'lock-new-gate', sec: 'concurrency', lang: 'cs', title: 'Take deposits from many threads without losing any',
    code:
`class Account
{
    private object Gate => new();
    public decimal Balance { get; private set; }

    public void Deposit(decimal amount)
    {
        lock (Gate) { Balance += amount; }
    }
}`,
    bug: 3,
    fix: `    private readonly object Gate = new();`,
    why: '=> makes Gate a property that builds a new object on every read, so each thread locks its own object and nobody waits. In a test, 100,000 parallel deposits of 1 ended somewhere between 27,000 and 45,000. = creates one shared object once, so the lock works (or, on .NET 9 and later, a System.Threading.Lock).' },

  { id: 'toupper-turkish', sec: 'strings', lang: 'cs', title: 'Send reminders for active loans (users pick their own culture)',
    code:
`using System.Globalization;

// Culture comes from the user's profile, e.g. tr-TR
CultureInfo.CurrentCulture = new CultureInfo(user.Culture);
foreach (var loan in loans)
{
    if (loan.Status.ToUpper() == "ACTIVE")
        SendReminder(loan);
}`,
    bug: 7,
    fix: `    if (string.Equals(loan.Status, "active",
            StringComparison.OrdinalIgnoreCase))`,
    why: 'ToUpper uses the current culture. In Turkish, "active".ToUpper() is "ACTİVE" with a dotted capital İ, so it never equals "ACTIVE" and Turkish users get no reminders. An ordinal ignore-case compare gives the same answer in every culture.' },

  { id: 'efcore-early-tolist', sec: 'efcore', lang: 'cs', title: 'Get one broker\'s loans that are over 30 days in arrears',
    code:
`public List<Loan> GetArrears(int brokerId)
{
    using var db = _factory.CreateDbContext();
    var loans = db.Loans.AsNoTracking().ToList();
    return loans
        .Where(l => l.BrokerId == brokerId && l.DaysInArrears > 30)
        .OrderBy(l => l.Id)
        .ToList();
}`,
    bug: 4,
    fix: `    var loans = db.Loans.AsNoTracking();`,
    why: 'ToList runs the query straight away, so every loan for every broker is read into memory and the filter runs in C#. Fine with 50 rows, slow with 500,000. Leave it as a query and the Where and OrderBy become SQL, so only the matching rows come back.' },

  { id: 'regex-no-timeout', sec: 'regex', lang: 'cs', title: 'Check a reference typed into a public web form',
    code:
`using System.Text.RegularExpressions;

public static class ReferenceCheck
{
    // words of letters/digits, single spaces between
    private static readonly Regex Pattern =
        new(@"^([A-Za-z0-9]+\\s?)*$");

    public static bool IsValid(string input) => Pattern.IsMatch(input);
}`,
    bug: 7,
    fix: `        new(@"^([A-Za-z0-9]+\\s?)*$", RegexOptions.None,
            TimeSpan.FromMilliseconds(250));`,
    why: 'The nested + and * let the engine try every way to split a long word when the match fails. In a test, 24 letters and a "!" took 2 to 4 seconds, and each extra letter roughly doubles it, so one request can tie up a CPU. The timeout stops it with RegexMatchTimeoutException (catch it and reject the input). RegexOptions.NonBacktracking also works.' },

  { id: 'cache-shared-key', sec: 'caching', lang: 'cs', title: 'Cache each broker\'s own loan list for 5 minutes',
    code:
`public async Task<List<Loan>> GetMyLoansAsync(int brokerId)
{
    const string key = "my-loans";
    if (_cache.TryGetValue(key, out List<Loan>? loans))
        return loans!;
    loans = await _repo.GetForBrokerAsync(brokerId);
    _cache.Set(key, loans, TimeSpan.FromMinutes(5));
    return loans;
}`,
    bug: 3,
    fix: `    string key = $"my-loans:{brokerId}";`,
    why: 'Every broker uses the same cache key, so the first broker\'s list is stored and then served to everyone else for 5 minutes: wrong data and a privacy leak. Put everything the result depends on (here brokerId) into the key.' },

  { id: 'reset-token-random', sec: 'security', lang: 'cs', title: 'Create the token for a password reset link',
    code:
`// Emailed as https://app/reset?token=...
public string CreateResetToken(int userId)
{
    string token = new Random().Next().ToString("x8");
    _tokens.SaveHash(userId, token, DateTime.UtcNow.AddMinutes(15));
    return token;
}`,
    bug: 4,
    fix: `    string token = RandomNumberGenerator.GetHexString(32);`,
    why: 'Random is built for games and sampling, not secrets, and Microsoft says never to use it for security. On .NET Framework it is seeded from the clock, so tokens made close together can be guessed, and Next() gives only about 2 billion values anyway. RandomNumberGenerator (System.Security.Cryptography) is a secure source, and 32 hex characters cannot be guessed.' },

  { id: 'vb-and-null', sec: 'vb', lang: 'vb', title: 'Show whether a loan has a balance (the id may not exist)',
    code:
`Protected Sub btnCheck_Click(sender As Object, e As EventArgs) _
        Handles btnCheck.Click
    Dim loan As Loan = FindLoan(txtLoanId.Text)
    If loan IsNot Nothing And loan.Balance > 0 Then
        lblStatus.Text = "Balance owing"
    Else
        lblStatus.Text = "Nothing owing (or no such loan)"
    End If
End Sub`,
    bug: 4,
    fix: `    If loan IsNot Nothing AndAlso loan.Balance > 0 Then`,
    why: 'And always evaluates both sides, so when no loan is found loan.Balance still runs and throws NullReferenceException. AndAlso stops after the first False, like && in C#.' },

  { id: 'vb-textbox-nothing', sec: 'webforms', lang: 'vb', title: 'Refuse to save an applicant with no surname',
    code:
`Protected Sub btnSave_Click(sender As Object, e As EventArgs) _
        Handles btnSave.Click
    If txtSurname.Text Is Nothing Then
        lblError.Text = "Surname is required"
        Return
    End If
    SaveApplicant(txtSurname.Text.Trim())
End Sub`,
    bug: 3,
    fix: `    If String.IsNullOrWhiteSpace(txtSurname.Text) Then`,
    why: 'An empty TextBox gives "", not Nothing, so Is Nothing is never True and a blank surname is saved. = Nothing would catch "" (VB treats them as equal) but not a few spaces. IsNullOrWhiteSpace catches all three.' },

  { id: 'vb-plus-concat', sec: 'vb', lang: 'vb', title: 'Build the reference: branch code then loan number ("20", 4417 → 204417)',
    code:
`' Option Strict Off, as in most older Web Forms projects
Dim branchCode As String = GetBranchCode()        ' "20"
Dim loanNo As Integer = CInt(Session("LoanNo"))   ' 4417
Dim reference As String = branchCode + loanNo
lblReference.Text = "Ref: " & reference`,
    bug: 4,
    fix: `Dim reference As String = branchCode & loanNo`,
    why: 'With Option Strict Off, + between a String and a number turns the string into a number and adds: "20" + 4417 is 4437. & always joins as text, giving 204417. Turning Option Strict On makes the + line a compile error.' },

  { id: 'sql-identity-trigger', sec: 'dataaccess', lang: 'sql', title: 'Insert a loan and return its new Id',
    code:
`CREATE PROCEDURE dbo.usp_Loan_Insert
    @BrokerId INT,
    @Amount   DECIMAL(18, 2),
    @LoanId   INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    -- dbo.Loan's audit trigger inserts into dbo.LoanAudit (IDENTITY)
    INSERT INTO dbo.Loan (BrokerId, Amount)
    VALUES (@BrokerId, @Amount);
    SET @LoanId = @@IDENTITY;
END`,
    bug: 11,
    fix: `    SET @LoanId = SCOPE_IDENTITY();`,
    why: '@@IDENTITY returns the last identity made anywhere in the session, and the audit trigger inserts after the loan, so you get the LoanAudit row\'s Id. The app then loads or updates the wrong loan. SCOPE_IDENTITY() only sees inserts in this procedure.' },

  { id: 'sql-not-in-null', sec: 'sqlsafety', lang: 'sql', title: 'List active brokers who have never been suspended',
    code:
`-- Suspension.BrokerId is NULL on old rows imported without a broker
SELECT b.BrokerId, b.Name
FROM dbo.Broker AS b
WHERE b.IsActive = 1
  AND b.BrokerId NOT IN (SELECT s.BrokerId FROM dbo.Suspension AS s)
ORDER BY b.Name;`,
    bug: 5,
    fix: `  AND NOT EXISTS (SELECT 1 FROM dbo.Suspension AS s
                  WHERE s.BrokerId = b.BrokerId)`,
    why: 'Once the subquery returns a single NULL, NOT IN compares every broker with NULL, gets UNKNOWN, and the query returns no rows at all. NOT EXISTS only looks for a matching row, so NULLs do no harm.' },

  { id: 'trigger-inserted-twice', sec: 'audit', lang: 'sql', title: 'Log the old and new rate for every loan an UPDATE changed',
    code:
`CREATE OR ALTER TRIGGER dbo.trg_Loans_RateAudit ON dbo.Loans
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    INSERT dbo.RateAudit (LoanId, OldRate, NewRate, ChangedAtUtc)
    SELECT i.Id, d.Rate, i.Rate, SYSUTCDATETIME()
    FROM   inserted AS i
    JOIN   inserted AS d ON d.Id = i.Id
    WHERE  d.Rate <> i.Rate;
END;`,
    bug: 9,
    fix: `    JOIN   deleted  AS d ON d.Id = i.Id`,
    why: 'inserted holds the rows after the update and deleted holds them as they were. Joined to itself, d.Rate always equals i.Rate, so the WHERE drops every row and no rate change is ever audited. Taking d from deleted gives the old rate.' },

  { id: 'decorator-self-resolve', sec: 'diadv', lang: 'cs', title: 'Wrap the loan repository with timing, without touching its callers',
    code:
`services.AddSingleton(TimeProvider.System);
services.AddScoped<SqlLoanRepository>();
services.AddScoped<ILoanRepository>(sp =>
    ActivatorUtilities.CreateInstance<TimedLoanRepository>(
        sp, sp.GetRequiredService<ILoanRepository>()));

public sealed class TimedLoanRepository(
    ILoanRepository inner, TimeProvider clock,
    ILogger<TimedLoanRepository> log) : ILoanRepository
{
    public Loan? Find(int id)
    {
        long start = clock.GetTimestamp();
        try { return inner.Find(id); }
        finally
        {
            log.LogInformation("Find {Id} took {Ms} ms", id,
                clock.GetElapsedTime(start).TotalMilliseconds);
        }
    }
}`,
    bug: 5,
    fix: `        sp, sp.GetRequiredService<SqlLoanRepository>()));`,
    why: 'Asking for ILoanRepository inside the factory for ILoanRepository runs the same factory again, which asks again, with no end. ValidateOnBuild can’t catch it, because the container can’t see inside a factory, so the app starts and the first request hangs, piling up threads and memory, instead of failing with a clear error. Resolve the inner class by its own type.' },

  { id: 'floating-package-version', sec: 'deps', lang: 'cs', title: 'Build the statement tool with the same packages every time',
    code:
`#:property TargetFramework=net8.0
#:property NuGetAuditMode=all
#:package Lending.Pdf@3.*
#:package ImageKit.Core@1.4.2

using Lending.Pdf;

var statement = new Statement("loan-1001.pdf");
statement.AddLine("Repayment", 2150.00m);
statement.Save();`,
    bug: 3,
    fix: `#:package Lending.Pdf@3.2.0`,
    why: '3.* means "the newest 3.x on the feed when restore runs". A Lending.Pdf release published overnight lands in the next build with no code change and no review, and if it changes rounding or layout, customers get different statements and nobody knows why. A fixed version only changes when someone edits it.' },

  { id: 'csv-backslash-quote', sec: 'exports', lang: 'cs', title: 'Quote a CSV field the way Excel expects',
    code:
`static class Csv
{
    // RFC 4180: quote a field holding a comma, quote or line break
    public static string Quote(string? value)
    {
        if (string.IsNullOrEmpty(value)) return "";
        return value.AsSpan().IndexOfAny(",\\"\\r\\n") >= 0
            ? "\\"" + value.Replace("\\"", "\\\\\\"") + "\\""
            : value;
    }
}`,
    bug: 8,
    fix: `            ? "\\"" + value.Replace("\\"", "\\"\\"") + "\\""`,
    why: 'CSV escapes a quote by doubling it, not with a backslash. For Jo "JJ" Lee the file gets "Jo \\"JJ\\" Lee". Excel takes the quote after the backslash as the end of the quoted text, so the cell shows stray backslashes and quotes, and a comma after that point splits the field and pushes the rest of the row into the wrong columns. Doubling gives "Jo ""JJ"" Lee".' },

  { id: 'prg-render-page', sec: 'idem', lang: 'cs', title: 'Save the application so a browser refresh can’t submit it twice',
    code:
`public async Task<IActionResult> OnPostAsync()
{
    if (!ModelState.IsValid) return Page();
    int id = await _applications.SubmitAsync(Input);
    TempData["Message"] = "Application submitted.";
    return Page();
}`,
    bug: 6,
    fix: `    return RedirectToPage("./Summary", new { id });`,
    why: 'Rendering the page straight from the POST leaves that POST as the last request the browser made. A refresh, after "Confirm form resubmission", sends it again and the broker gets a second application. Redirecting makes the browser load the summary with a GET, so a refresh only reloads it.' },

  { id: 'base-address-slash', sec: 'httpapi', lang: 'cs', title: 'Ask the valuation provider’s v2 API for an order’s status',
    code:
`services.AddHttpClient<ValuationClient>(c =>
{
    c.BaseAddress = new Uri("https://api.valuations.example/v2");
    c.DefaultRequestHeaders.Accept.ParseAdd("application/json");
});

public sealed class ValuationClient(HttpClient http)
{
    public Task<string> GetStatusAsync(string orderId) =>
        http.GetStringAsync($"orders/{orderId}/status");
}`,
    bug: 3,
    fix: `    c.BaseAddress = new Uri("https://api.valuations.example/v2/");`,
    why: 'Without the trailing slash, v2 counts as a file name and the relative path replaces it, so the call goes to /orders/77/status instead of /v2/orders/77/status. The provider answers 404, or an old API version answers with a different shape. Ending BaseAddress with / keeps v2 in every URL.' },

  { id: 'xslt-trusted-settings', sec: 'xslt', lang: 'cs', title: 'Compile partner stylesheets at startup with document() and scripts off',
    code:
`public sealed class StylesheetRegistry
{
    readonly Dictionary<string, XslCompiledTransform> _byName = new();

    public StylesheetRegistry(string dir)
    {
        foreach (var path in Directory.EnumerateFiles(dir, "*.xslt"))
        {
            var xslt = new XslCompiledTransform();
            xslt.Load(path, XsltSettings.TrustedXslt, null);
            _byName.Add(Path.GetFileNameWithoutExtension(path), xslt);
        }
    }
}`,
    bug: 10,
    fix: `            xslt.Load(path, XsltSettings.Default, null);`,
    why: 'TrustedXslt turns document() on. A changed or careless stylesheet can then read any XML file the service can reach, such as a config file with a connection string, and copy it into the request sent to the valuer. XsltSettings.Default keeps document() and scripts off, so that stylesheet throws instead.' },

  { id: 'vb-service-relative-path', sec: 'winsvc', lang: 'vb', title: 'Read the rate file that ships next to the service exe',
    code:
`Imports System.IO

Public Class RateFileReader
    ' the file ships in a Data folder next to the service exe
    Private ReadOnly _ratesPath As String =
        Path.Combine("Data", "rates.json")

    Public Function Load() As String
        Return File.ReadAllText(_ratesPath)
    End Function
End Class`,
    bug: 6,
    fix: `        Path.Combine(AppContext.BaseDirectory, "Data", "rates.json")`,
    why: 'Windows starts every service with its current directory set to C:\\Windows\\System32, so the relative path means C:\\Windows\\System32\\Data\\rates.json. It works from Visual Studio, then throws on the server and the rate refresh fails. AppContext.BaseDirectory is the exe’s own folder however the process was started.' },

  { id: 'tvp-left-join', sec: 'bulk', lang: 'sql', title: 'Settle only the loans ticked on the screen',
    code:
`CREATE OR ALTER PROCEDURE dbo.usp_Loan_SettleMany
    @LoanIds dbo.IntList READONLY
AS
SET NOCOUNT ON;
UPDATE l
SET    Status = 'Settled', SettledUtc = SYSUTCDATETIME()
FROM   dbo.Loans AS l
LEFT JOIN @LoanIds AS i ON i.Id = l.Id
WHERE  l.Status = 'Approved';`,
    bug: 8,
    fix: `JOIN   @LoanIds AS i ON i.Id = l.Id`,
    why: 'A LEFT JOIN keeps every row from dbo.Loans, matched or not, so the UPDATE settles every approved loan in the book, not just the three the user ticked. An inner JOIN keeps only the loans whose id is in the list.' },
];
