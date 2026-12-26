// "Old vs new" pairs for the study tools: the same everyday task in the old stack
// (ASP.NET Web Forms / System.Web on .NET Framework in VB.NET, or classic ASP VBScript)
// and in ASP.NET Core (.NET 8+, C#).
// How checked: every C# side was compiled and run on .NET 8 (dotnet run, Microsoft.NET.Sdk.Web;
// Dapper and Microsoft.Data.SqlClient stubbed, APIs checked on Microsoft Learn). Every VB.NET side
// was compiled with Option Strict On against System.Web stubs, and its APIs checked on Microsoft Learn.
// VBScript sides can't be compiled here: checked by reading.
// PAIRS = [{ id, sec (chapter id), title, old: { lang, label, code }, neu: { lang, label, code }, why }]
// Keep ids stable.
const PAIRS = window.PAIRS = [
  { id: 'read-setting', sec: 'config', title: 'Read a setting',
    old: { lang: 'vb', label: 'Web Forms · VB.NET', code:
`' web.config
' <appSettings>
'   <add key="MaxLoanTermYears" value="30" />
' </appSettings>
Public Class LoanLimits
    Public Shared Function MaxTermYears() As Integer
        Dim raw = ConfigurationManager.AppSettings("MaxLoanTermYears")
        Return Integer.Parse(raw) ' throws if the key is missing
    End Function
End Class` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C#', code:
`// appsettings.json: { "Loans": { "MaxTermYears": 30 } }
builder.Services.AddOptions<LoanOptions>()
    .BindConfiguration("Loans")
    .ValidateDataAnnotations()
    .ValidateOnStart();

app.MapGet("/limits", (IOptions<LoanOptions> o) =>
    o.Value.MaxTermYears);

public class LoanOptions
{
    [Range(1, 40)] public int MaxTermYears { get; set; }
}` },
    why: 'A typo in the old key name returns Nothing, and nobody finds out until a user opens the page that reads it. ValidateOnStart refuses to start the app when the value is missing or out of range, and the same value can come from appsettings.json, an environment variable or a secret store without a code change. ConfigurationManager is fine to keep while the app stays on .NET Framework.' },

  { id: 'global-errors', sec: 'exceptions', title: 'Handle every unhandled error',
    old: { lang: 'vb', label: 'Web Forms · VB.NET', code:
`' Global.asax.vb
Sub Application_Error(sender As Object, e As EventArgs)
    Dim ex As Exception = Server.GetLastError()
    If TypeOf ex Is HttpUnhandledException _
            AndAlso ex.InnerException IsNot Nothing Then
        ex = ex.InnerException
    End If
    ErrorLog.Write(ex)
    Server.ClearError()
    Dim code = If(TypeOf ex Is LoanNotFoundException, 404, 500)
    Response.Redirect("~/Error.aspx?code=" & code, False)
End Sub` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C#', code:
`builder.Services.AddExceptionHandler<NotFoundHandler>();
builder.Services.AddProblemDetails(); // fallback: 500 as JSON
app.UseExceptionHandler();
sealed class NotFoundHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext ctx,
        Exception ex, CancellationToken ct)
    {
        if (ex is not LoanNotFoundException) return false;
        await TypedResults.Problem(title: "Loan not found",
            statusCode: 404).ExecuteAsync(ctx);
        return true;
    }
}` },
    why: 'The old handler redirects, so the browser gets a 302 and then a 200 error page, and a script calling the page never sees a real error code. The new pipeline answers with a true 404 or 500 as ProblemDetails JSON, without the stack trace or exception message. On .NET 8 and 9 the middleware logs every exception; .NET 10 skips that log when a handler returns true, so log there if a handled error matters. Application_Error remains the right single place while the site is Web Forms.' },

  { id: 'every-request', sec: 'middleware', title: 'Run code on every request',
    old: { lang: 'vb', label: 'Web Forms · VB.NET', code:
`Public Class TimingModule
    Implements IHttpModule
    Public Sub Init(app As HttpApplication) Implements IHttpModule.Init
        AddHandler app.BeginRequest,
            Sub(s, e) app.Context.Items("sw") = Stopwatch.StartNew()
        AddHandler app.EndRequest, Sub(s, e)
            Dim sw = DirectCast(app.Context.Items("sw"), Stopwatch)
            Trace.WriteLine(
                $"{app.Request.Path} took {sw.ElapsedMilliseconds} ms")
        End Sub
    End Sub
    Public Sub Dispose() Implements IHttpModule.Dispose
    End Sub
End Class` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C#', code:
`app.Use(async (ctx, next) =>
{
    var start = Stopwatch.GetTimestamp();
    await next(ctx);
    var ms = Stopwatch.GetElapsedTime(start).TotalMilliseconds;
    app.Logger.LogInformation("{Path} took {Ms} ms",
        ctx.Request.Path, ms);
});` },
    why: 'Middleware is a function in Program.cs that wraps the rest of the pipeline, so the order of every step is visible in one file instead of split between code and the modules list in web.config. It can also take services from DI. The module does the same job and is fine to keep while the site runs on System.Web.' },

  { id: 'current-user', sec: 'security', title: 'Get the signed-in user',
    old: { lang: 'vb', label: 'Web Forms · VB.NET', code:
`Protected Sub Page_Load(sender As Object, e As EventArgs) _
        Handles Me.Load
    If Not User.Identity.IsAuthenticated Then
        FormsAuthentication.RedirectToLoginPage()
        Return
    End If
    lblBroker.Text = Server.HtmlEncode(User.Identity.Name)
    pnlAdmin.Visible = User.IsInRole("LoanAdmin")
End Sub
' A class library can only reach the user through
' HttpContext.Current.User, and HttpContext.Current
' is Nothing in a unit test, so that line throws` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C#', code:
`app.MapGet("/me", (ClaimsPrincipal user) => new
{
    Broker = user.Identity?.Name,
    BrokerId = user.FindFirstValue("broker_id"),
    IsAdmin = user.IsInRole("LoanAdmin")
})
.RequireAuthorization();` },
    why: 'The endpoint receives the user as a parameter, so a unit test can pass in any ClaimsPrincipal it likes. Code that reads HttpContext.Current.User needs a live request: in a test HttpContext.Current is Nothing, so it throws a NullReferenceException. RequireAuthorization turns anonymous callers away before your code runs, as a web.config <authorization> rule does for Web Forms, so no page needs its own check.' },

  { id: 'session-value', sec: 'session', title: 'Keep a value in session',
    old: { lang: 'vb', label: 'Classic ASP · VBScript', code:
`<%
' Session lives in this IIS worker process only
If Session("BrokerId") = "" Then
    Response.Redirect "/login.asp"
End If
Session("LastLoanId") = Request.QueryString("loanId")
Session.Timeout = 30 ' minutes
Response.Write "Broker " & Server.HTMLEncode(Session("BrokerId"))
%>` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C#', code:
`builder.Services.AddDistributedMemoryCache(); // or SQL / Redis
builder.Services.AddSession(o =>
    o.IdleTimeout = TimeSpan.FromMinutes(30));
app.UseSession(); // session is off unless you add it

app.MapGet("/loan/{loanId}", (string loanId, HttpContext ctx) =>
{
    var brokerId = ctx.Session.GetString("BrokerId");
    if (brokerId is null) return Results.Redirect("/login");
    ctx.Session.SetString("LastLoanId", loanId);
    return Results.Text($"Broker {brokerId}");
});` },
    why: 'ASP.NET Core session is off until you add AddSession and UseSession, and it stores only strings, 32-bit integers and byte arrays, so objects have to be turned into JSON first. It is kept in IDistributedCache, so with a SQL Server or Redis store (and shared Data Protection keys) it survives a restart and works on every server. It also does not lock: two requests at once can overwrite each other, where classic ASP and Web Forms made the second request wait.' },

  { id: 'cache-lookup', sec: 'caching', title: 'Cache a lookup list',
    old: { lang: 'vb', label: 'Web Forms · VB.NET', code:
`Public Function GetLoanTypes() As List(Of LoanType)
    Dim cached = TryCast(HttpRuntime.Cache("LoanTypes"),
                         List(Of LoanType))
    If cached IsNot Nothing Then Return cached

    Dim types = LoanTypeRepository.LoadAll()
    HttpRuntime.Cache.Insert("LoanTypes", types, Nothing,
        DateTime.UtcNow.AddMinutes(10), Cache.NoSlidingExpiration)
    Return types
End Function` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C#', code:
`// Program.cs: builder.Services.AddMemoryCache();
public class LoanTypeService(IMemoryCache cache, LoanTypeRepo repo)
{
    public async Task<List<LoanType>> GetAllAsync() =>
        await cache.GetOrCreateAsync("loan-types", entry =>
        {
            entry.AbsoluteExpirationRelativeToNow =
                TimeSpan.FromMinutes(10);
            return repo.LoadAllAsync();
        }) ?? [];
}` },
    why: 'Both do the same thing: look, load on a miss, keep it for 10 minutes. IMemoryCache arrives through the constructor, so a test can hand it an empty cache, and GetOrCreateAsync keeps look-load-store in one call. Neither stops many requests loading the list at once when it expires; HybridCache (a .NET 9 package that also runs on .NET 8) does. HttpRuntime.Cache is fine to keep on .NET Framework.' },

  { id: 'call-api', sec: 'plumbing', title: 'Call another web API',
    old: { lang: 'vb', label: 'Web Forms · VB.NET', code:
`Public Function GetValuation(propertyId As String) As Valuation
    Using client As New WebClient()
        client.Headers.Add("Accept", "application/json")
        Dim json = client.DownloadString(
            "https://valuations.example.com/api/v1/" &
            Uri.EscapeDataString(propertyId))
        Return New JavaScriptSerializer().Deserialize(Of Valuation)(json)
    End Using
End Function` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C#', code:
`builder.Services.AddHttpClient<ValuationClient>(c =>
{
    c.BaseAddress = new Uri("https://valuations.example.com/api/v1/");
    c.Timeout = TimeSpan.FromSeconds(10);
});

public class ValuationClient(HttpClient http)
{
    public Task<Valuation?> GetAsync(string propertyId,
        CancellationToken ct) =>
        http.GetFromJsonAsync<Valuation>(
            Uri.EscapeDataString(propertyId), ct);
}` },
    why: 'DownloadString holds a thread until the other service answers, for up to WebClient\'s 100-second default. The typed client is async, keeps the address and a 10-second timeout in one place, and IHttpClientFactory reuses connections while still picking up DNS changes. WebClient is marked obsolete from .NET 6.' },

  { id: 'return-json', sec: 'apidesign', title: 'Return JSON from a URL',
    old: { lang: 'vb', label: 'Web Forms · VB.NET', code:
`Public Class LoanStatusHandler : Implements IHttpHandler
    Public Sub ProcessRequest(ctx As HttpContext) _
            Implements IHttpHandler.ProcessRequest
        Dim id = Integer.Parse(ctx.Request.QueryString("id"))
        Dim status = LoanRepository.GetStatus(id)
        ctx.Response.ContentType = "application/json"
        ctx.Response.Write(New JavaScriptSerializer().Serialize(status))
    End Sub
    Public ReadOnly Property IsReusable As Boolean = True _
            Implements IHttpHandler.IsReusable
End Class` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C#', code:
`app.MapGet("/loans/{id:int}/status",
    async Task<Results<Ok<LoanStatus>, NotFound>> (
        int id, LoanRepository repo, CancellationToken ct) =>
    {
        var status = await repo.GetStatusAsync(id, ct);
        return status is null
            ? TypedResults.NotFound()
            : TypedResults.Ok(status);
    });` },
    why: 'In the .ashx handler, ?id=abc throws and becomes a 500, and a missing loan comes back as 200 with null. The route only matches a number, a missing loan is a real 404, and the declared result types show up in the OpenAPI document. JavaScriptSerializer also writes dates in an old /Date(…)/ format that most new clients don\'t expect.' },

  { id: 'background-work', sec: 'jobs', title: 'Do work after the response',
    old: { lang: 'vb', label: 'Web Forms · VB.NET', code:
`Protected Sub btnSend_Click(sender As Object, e As EventArgs) _
        Handles btnSend.Click
    Dim loanId = CInt(hidLoanId.Value)
    ' Doesn't hold up the response; can be lost on a recycle
    HostingEnvironment.QueueBackgroundWorkItem(
        Function(ct) LenderGateway.SendAsync(loanId, ct))
    lblStatus.Text = "Sent for processing"
End Sub` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C#', code:
`builder.Services.AddSingleton(Channel.CreateBounded<int>(100));
builder.Services.AddHostedService<LenderSender>();
app.MapPost("/loans/{id:int}/send", (int id, Channel<int> q) =>
    q.Writer.TryWrite(id)
        ? Results.Accepted()
        : Results.StatusCode(503)); // queue full
class LenderSender(Channel<int> q, LenderGateway gw,
    ILogger<LenderSender> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        await foreach (var id in q.Reader.ReadAllAsync(ct))
        {
            try { await gw.SendAsync(id, ct); }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                log.LogError(ex, "Send failed for loan {LoanId}", id);
            }
        }
    }
}` },
    why: 'QueueBackgroundWorkItem only asks ASP.NET to delay shutdown a little, so a recycle can still drop the send. The BackgroundService runs for the life of the app, and the bounded channel answers 503 when 100 sends are already waiting instead of growing memory without limit. The try/catch matters: an exception that escapes ExecuteAsync stops the whole app, website included. Both keep the queue in memory, so a restart loses what is waiting: save jobs that matter to a table first.' },

  { id: 'query-db', sec: 'dataaccess', title: 'Query the database',
    old: { lang: 'vb', label: 'Web Forms · VB.NET', code:
`Dim cs As String = ConfigurationManager _
    .ConnectionStrings("LoanDb").ConnectionString
Dim ds As New DataSet()
Using conn As New SqlConnection(cs)
    Dim cmd As New SqlCommand("dbo.usp_Loan_ListByBroker", conn)
    cmd.CommandType = CommandType.StoredProcedure
    cmd.Parameters.Add("@BrokerId", SqlDbType.Int).Value = brokerId
    Dim da As New SqlDataAdapter(cmd)
    da.Fill(ds) ' opens and closes the connection itself
End Using
gvLoans.DataSource = ds.Tables(0)
gvLoans.DataBind()` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C# · Dapper', code:
`// appsettings.json: "ConnectionStrings": { "LoanDb": "..." }
public class LoanQueries(IConfiguration config)
{
    public async Task<IEnumerable<LoanRow>> ListByBrokerAsync(
        int brokerId)
    {
        await using var conn = new SqlConnection(
            config.GetConnectionString("LoanDb"));
        return await conn.QueryAsync<LoanRow>(
            "dbo.usp_Loan_ListByBroker", new { BrokerId = brokerId },
            commandType: CommandType.StoredProcedure);
    }
}` },
    why: 'A DataTable hands back every column as Object, so a wrong cast fails only when that line runs. Dapper maps each row onto a typed LoanRow class by column name (a renamed column just leaves that property at its default, so test the mapping), the async call frees the thread while SQL Server works, and the connection string can come from any configuration layer. A DataSet bound to a GridView is fine to keep inside a Web Forms page.' },

  { id: 'log-message', sec: 'plumbing', title: 'Write a log message',
    old: { lang: 'vb', label: 'Web Forms · VB.NET · log4net', code:
`Imports log4net

Public Class LoanService
    Private Shared ReadOnly Log As ILog =
        LogManager.GetLogger(GetType(LoanService))

    Public Sub Approve(loanId As Integer, amount As Decimal)
        Log.InfoFormat("Approved loan {0} for {1}", loanId, amount)
    End Sub
End Class` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C#', code:
`public class LoanService(ILogger<LoanService> logger)
{
    public void Approve(int loanId, decimal amount)
    {
        logger.LogInformation(
            "Approved loan {LoanId} for {Amount}", loanId, amount);
    }
}` },
    why: 'InfoFormat builds one finished sentence, so the loan id is just text inside it. The message template keeps LoanId and Amount as separate fields, so a structured log store can find every line with LoanId 1234, and ILogger arrives through the constructor, so a test can check what was logged. log4net itself still works on modern .NET, so a large log4net setup does not have to move in one go.' },

  { id: 'asp-recordset', sec: 'sqlsafety', title: 'List rows from a query-string id',
    old: { lang: 'vb', label: 'Classic ASP · VBScript', code:
`<%
Dim conn, rs
Set conn = Server.CreateObject("ADODB.Connection")
conn.Open Application("LoanDbConn")
Set rs = Server.CreateObject("ADODB.Recordset")
rs.Open "SELECT LoanId, Amount FROM Loan WHERE BrokerId = " & _
    Request.QueryString("brokerId"), conn
Do While Not rs.EOF
    Response.Write rs("LoanId") & ": " & rs("Amount") & "<br>"
    rs.MoveNext
Loop
rs.Close : conn.Close
Set rs = Nothing : Set conn = Nothing
%>` },
    neu: { lang: 'cs', label: 'ASP.NET Core · C# · Dapper', code:
`app.MapGet("/brokers/{brokerId:int}/loans", async (int brokerId,
    IConfiguration config) =>
{
    await using var conn = new SqlConnection(
        config.GetConnectionString("LoanDb"));
    return await conn.QueryAsync<LoanSummary>(
        "SELECT LoanId, Amount FROM Loan WHERE BrokerId = @brokerId",
        new { brokerId });
});` },
    why: 'The classic page pastes the query string into the SQL, so ?brokerId=1 OR 1=1 lists every broker\'s loans: that is SQL injection. The new route accepts only a number, sends it as a parameter, and closes the connection even when the query throws. Classic ASP can use parameters too, through ADODB.Command: the fix is parameters, not the language.' },
];
