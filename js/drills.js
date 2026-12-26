// "Predict the output" drills for the study tools. Every output was checked by running the code (dotnet run, .NET 11 SDK).
// DRILLS = [{ id, sec (chapter id), lang ('cs' | 'vb'), code, q?, options[4], answer (0-3), why }]
// Keep ids stable: solved drills are stored by id in localStorage dfg.drills.
const DRILLS = window.DRILLS = [
  { id: 'deferred-where', sec: 'linq', lang: 'cs', code:
`var nums = new List<int> { 1, 2, 3 };
var big = nums.Where(n => n > 1);
nums.Add(4);
Console.WriteLine(big.Count());`,
    options: ['2', '3', '4', 'It throws InvalidOperationException'], answer: 1,
    why: 'Where does not run when you write it. It runs when Count() asks for the items, and by then the list already holds 4. So 2, 3 and 4 pass the filter.' },

  { id: 'double-decimal', sec: 'money', lang: 'cs', code:
`Console.WriteLine(0.1 + 0.2 == 0.3);
Console.WriteLine(0.1m + 0.2m == 0.3m);`,
    options: ['True, True', 'False, True', 'False, False', 'True, False'], answer: 1,
    why: 'A double stores binary fractions, so 0.1 and 0.2 are a tiny bit off and their sum is not exactly 0.3. A decimal stores base-10 digits, so 0.1m + 0.2m is exactly 0.3m. That is why money uses decimal.' },

  { id: 'round-half-even', sec: 'money', lang: 'cs', code:
`Console.WriteLine(Math.Round(2.5m));
Console.WriteLine(Math.Round(3.5m));`,
    options: ['3, 4', '2, 4', '2, 3', '3, 3'], answer: 1,
    why: 'Math.Round sends a value that is exactly half way to the nearest even number by default (banker\u2019s rounding). Pass MidpointRounding.AwayFromZero when a rule says "round half up".' },

  { id: 'int-division', sec: 'money', lang: 'cs', code:
`int total = 7, months = 2;
decimal each = total / months;
Console.WriteLine(each);`,
    options: ['3.5', '3', '4', 'It does not compile'], answer: 1,
    why: 'Both operands are int, so C# does integer division first and throws away the .5. Only then is the result 3 converted to decimal. Cast one side first: (decimal)total / months.' },

  { id: 'record-equality', sec: 'language', lang: 'cs', code:
`var a = new Loan(1, 500m);
var b = new Loan(1, 500m);
Console.WriteLine(a == b);
Console.WriteLine(ReferenceEquals(a, b));

record Loan(int Id, decimal Amount);`,
    options: ['True, False', 'False, False', 'True, True', 'False, True'], answer: 0,
    why: 'A record compares its values, so two records with the same Id and Amount are equal. They are still two separate objects, so ReferenceEquals is False.' },

  { id: 'record-with', sec: 'language', lang: 'cs', code:
`var a = new Loan(1, 500m);
var b = a with { Amount = 900m };
Console.WriteLine($"{a.Amount} {b.Amount}");

record Loan(int Id, decimal Amount);`,
    options: ['900 900', '500 900', '500 500', 'It does not compile'], answer: 1,
    why: 'with makes a copy with the changed value and leaves the original alone. Nothing else holding a can see its Amount change.' },

  { id: 'whenall-first', sec: 'async', lang: 'cs', code:
`try
{
    await Task.WhenAll(Fail("A"), Fail("B"));
}
catch (Exception ex)
{
    Console.WriteLine(ex.Message);
}

static async Task Fail(string name)
{
    await Task.Yield();
    throw new InvalidOperationException(name);
}`,
    options: ['A', 'B', 'One or more errors occurred. (A) (B)', 'Nothing: the exceptions are lost'], answer: 0,
    why: 'Both tasks fail, but await rethrows only the first exception. The other one is still on the task: read Task.Exception.InnerExceptions when you need every error.' },

  { id: 'emoji-length', sec: 'strings', lang: 'cs', code:
`var s = "👍";
Console.WriteLine(s.Length);`,
    options: ['1', '2', '4', '0'], answer: 1,
    why: 'Length counts UTF-16 chars, not what a person sees. This emoji needs two chars (a surrogate pair), so cutting a string by Length can split it in half.' },

  { id: 'lost-updates', sec: 'concurrency', lang: 'cs', q: 'What does this print, almost every run?', code:
`int count = 0;
Parallel.For(0, 100_000, _ => count++);
Console.WriteLine(count == 100_000);`,
    options: ['True', 'False', 'It does not compile', 'It throws'], answer: 1,
    why: 'count++ is a read, an add and a write. Two threads read the same value and both write back the same result, so increments are lost. Use Interlocked.Increment(ref count).' },

  { id: 'firstordefault-int', sec: 'linq', lang: 'cs', code:
`var ids = new List<int>();
Console.WriteLine(ids.FirstOrDefault());`,
    options: ['An empty line (null)', '0', 'It throws InvalidOperationException', '-1'], answer: 1,
    why: 'The default of int is 0, not null. So 0 can mean "no items" or "the first id is 0". Check Any(), or use a nullable type, when 0 is a real value.' },

  { id: 'parse-culture', sec: 'money', lang: 'cs', code:
`using System.Globalization;

var d = DateTime.Parse("01/02/2026", CultureInfo.GetCultureInfo("en-US"));
Console.WriteLine(d.ToString("d MMMM", CultureInfo.GetCultureInfo("en-AU")));`,
    options: ['1 February', '2 January', '1 January', 'It throws FormatException'], answer: 1,
    why: 'The US culture reads month first, so 01/02 is 2 January. The same text read as en-AU would be 1 February. Parse dates with a fixed format or culture, never the server\u2019s default.' },

  { id: 'finally-return', sec: 'exceptions', lang: 'cs', code:
`Console.WriteLine(Get());

static int Get()
{
    int x = 1;
    try { return x; }
    finally { x = 2; }
}`,
    options: ['1', '2', '0', 'It does not compile'], answer: 0,
    why: 'return x copies the value 1 before finally runs. Changing x in finally changes the variable, not the value already being returned.' },

  { id: 'loop-closure', sec: 'language', lang: 'cs', code:
`var actions = new List<Action>();
for (int i = 0; i < 3; i++) actions.Add(() => Console.Write(i));
foreach (var a in actions) a();`,
    options: ['012', '333', '222', '000'], answer: 1,
    why: 'All three lambdas capture the same variable i, not its value at the time. They run after the loop ends, when i is 3. Copy it first (var n = i;) or use foreach, which gets a fresh variable each pass.' },

  { id: 'nullable-lifted', sec: 'language', lang: 'cs', code:
`int? a = null;
Console.WriteLine(a + 1 == null);
Console.WriteLine(a > 0 || a <= 0);`,
    options: ['True, False', 'False, True', 'True, True', 'It throws NullReferenceException'], answer: 0,
    why: 'Arithmetic with null gives null, so a + 1 is null. Every comparison with null (>, <=) is false, so even "greater than 0 or not" is false. Handle null on purpose with ?? or HasValue.' },

  { id: 'tryadd-order', sec: 'plumbing', lang: 'cs', code:
`using Microsoft.Extensions.DependencyInjection.Extensions;

var services = new ServiceCollection();
services.TryAddSingleton<IRateSource, DefaultRateSource>();
services.AddSingleton<IRateSource, CachedRateSource>();
services.TryAddSingleton<IRateSource, FakeRateSource>();
var sp = services.BuildServiceProvider();
Console.WriteLine(sp.GetRequiredService<IRateSource>().GetType().Name);
Console.WriteLine(sp.GetServices<IRateSource>().Count());`,
    options: ['FakeRateSource, 3', 'CachedRateSource, 2', 'DefaultRateSource, 1', 'CachedRateSource, 3'], answer: 1,
    why: 'The first TryAdd adds Default because nothing is registered yet. Add always appends Cached. The last TryAdd is skipped because IRateSource is already registered. One service resolves to the last registration, Cached, and both are in the list.' },

  { id: 'stj-defaults', sec: 'serialization', lang: 'cs', code:
`using System.Text.Json;

Console.WriteLine(JsonSerializer.Serialize(new Loan(7, 500m)));

record Loan(int Id, decimal Amount);`,
    options: ['{"id":7,"amount":500}', '{"Id":7,"Amount":500}', '{"Id":7,"Amount":500.0}', '{"id":7,"amount":"500"}'], answer: 1,
    why: 'Plain JsonSerializer keeps C# names as they are. ASP.NET Core uses the web defaults, which turn them into camelCase. JSON written one way and read the other can silently miss fields.' },

  { id: 'boxed-equals', sec: 'generics', lang: 'cs', code:
`object a = 5, b = 5;
Console.WriteLine(a == b);
Console.WriteLine(a.Equals(b));`,
    options: ['True, True', 'False, True', 'True, False', 'False, False'], answer: 1,
    why: 'Each 5 is boxed into its own object. == on object compares references, so it is False. Equals is overridden by int to compare the values, so it is True.' },

  { id: 'vb-cint', sec: 'vb', lang: 'vb', code:
`Console.WriteLine(CInt(2.5))
Console.WriteLine(CInt(3.5))
Console.WriteLine(7 \\ 2)`,
    options: ['3, 4, 3', '2, 4, 3', '2, 4, 3.5', '3, 4, 4'], answer: 1,
    why: 'CInt rounds a half to the even number, so 2.5 becomes 2 and 3.5 becomes 4. The backslash is VB\u2019s integer division, so 7 \\ 2 is 3. Use Math.Floor or Math.Round with a MidpointRounding when the rule says otherwise.' },
];
