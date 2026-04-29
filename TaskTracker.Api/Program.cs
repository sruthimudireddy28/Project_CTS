using System.Collections.Concurrent;

var builder = WebApplication.CreateBuilder(args);

const string angularClientPolicy = "AngularClient";

builder.Services.AddCors(options =>
{
    options.AddPolicy(angularClientPolicy, policy =>
    {
        policy.WithOrigins("http://localhost:4200")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var tasks = new ConcurrentDictionary<int, TaskItem>(
    new[]
    {
        new KeyValuePair<int, TaskItem>(1, new TaskItem(1, "Draft API endpoints", "Work", true, DateTime.UtcNow.AddDays(-2))),
        new KeyValuePair<int, TaskItem>(2, new TaskItem(2, "Sketch Angular layout", "Design", false, DateTime.UtcNow.AddHours(-9))),
        new KeyValuePair<int, TaskItem>(3, new TaskItem(3, "Connect add-task form", "Coding", false, DateTime.UtcNow.AddHours(-3)))
    });

var nextId = 3;

var app = builder.Build();

app.UseCors(angularClientPolicy);

app.MapGet("/", () => Results.Ok(new
{
    name = "TaskTracker API",
    endpoints = new[]
    {
        "GET /api/tasks",
        "POST /api/tasks",
        "PUT /api/tasks/{id}/toggle",
        "DELETE /api/tasks/{id}"
    }
}));

app.MapGet("/api/tasks", () =>
{
    var orderedTasks = tasks.Values
        .OrderBy(task => task.Completed)
        .ThenByDescending(task => task.CreatedAtUtc);

    return Results.Ok(orderedTasks);
});

app.MapPost("/api/tasks", (CreateTaskRequest request) =>
{
    var title = request.Title?.Trim();
    if (string.IsNullOrWhiteSpace(title))
    {
        return Results.BadRequest(new { message = "A task title is required." });
    }

    var category = string.IsNullOrWhiteSpace(request.Category) ? "General" : request.Category.Trim();
    var id = Interlocked.Increment(ref nextId);
    var task = new TaskItem(id, title, category, false, DateTime.UtcNow);

    tasks[id] = task;

    return Results.Created($"/api/tasks/{task.Id}", task);
});

app.MapPut("/api/tasks/{id:int}/toggle", (int id) =>
{
    if (!tasks.TryGetValue(id, out var currentTask))
    {
        return Results.NotFound(new { message = $"Task {id} was not found." });
    }

    var updatedTask = currentTask with { Completed = !currentTask.Completed };
    tasks[id] = updatedTask;

    return Results.Ok(updatedTask);
});

app.MapDelete("/api/tasks/{id:int}", (int id) =>
{
    return tasks.TryRemove(id, out _)
        ? Results.NoContent()
        : Results.NotFound(new { message = $"Task {id} was not found." });
});

app.Run();

internal record TaskItem(int Id, string Title, string Category, bool Completed, DateTime CreatedAtUtc);

internal record CreateTaskRequest(string Title, string Category);
