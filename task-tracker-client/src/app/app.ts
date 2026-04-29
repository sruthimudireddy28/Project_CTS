import { CommonModule, DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { TaskApiService, TaskItem } from './task-api.service';

@Component({
  selector: 'app-root',
  imports: [CommonModule, DatePipe, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly api = inject(TaskApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly tasks = signal<TaskItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly busyTaskId = signal<number | null>(null);
  protected readonly errorMessage = signal('');
  protected readonly visibleTasks = computed(() =>
    [...this.tasks()].sort((left, right) => {
      if (left.completed !== right.completed) {
        return Number(left.completed) - Number(right.completed);
      }

      return Date.parse(right.createdAtUtc) - Date.parse(left.createdAtUtc);
    })
  );
  protected readonly completedCount = computed(
    () => this.tasks().filter((task) => task.completed).length
  );
  protected readonly pendingCount = computed(
    () => this.tasks().length - this.completedCount()
  );
  protected readonly spotlightCategory = computed(() => {
    const categoryCounts = this.tasks().reduce<Record<string, number>>((counts, task) => {
      counts[task.category] = (counts[task.category] ?? 0) + 1;
      return counts;
    }, {});

    return (
      Object.entries(categoryCounts).sort((left, right) => right[1] - left[1])[0]?.[0] ?? 'General'
    );
  });

  protected newTaskTitle = '';
  protected selectedCategory = 'Work';

  constructor() {
    this.loadTasks();
  }

  protected addTask(): void {
    const title = this.newTaskTitle.trim();
    if (!title) {
      this.errorMessage.set('Enter a task title before adding it.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    this.api
      .createTask({ title, category: this.selectedCategory })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false))
      )
      .subscribe({
        next: (task) => {
          this.tasks.update((tasks) => [...tasks, task]);
          this.newTaskTitle = '';
          this.selectedCategory = 'Work';
        },
        error: () => {
          this.errorMessage.set('The API could not save the task. Make sure the backend is running.');
        }
      });
  }

  protected toggleTask(task: TaskItem): void {
    this.busyTaskId.set(task.id);
    this.errorMessage.set('');

    this.api
      .toggleTask(task.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busyTaskId.set(null))
      )
      .subscribe({
        next: (updatedTask) => {
          this.tasks.update((tasks) =>
            tasks.map((currentTask) => (currentTask.id === updatedTask.id ? updatedTask : currentTask))
          );
        },
        error: () => {
          this.errorMessage.set('The API could not update that task right now.');
        }
      });
  }

  protected deleteTask(task: TaskItem): void {
    this.busyTaskId.set(task.id);
    this.errorMessage.set('');

    this.api
      .deleteTask(task.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busyTaskId.set(null))
      )
      .subscribe({
        next: () => {
          this.tasks.update((tasks) => tasks.filter((currentTask) => currentTask.id !== task.id));
        },
        error: () => {
          this.errorMessage.set('The API could not delete that task right now.');
        }
      });
  }

  protected isBusy(taskId: number): boolean {
    return this.busyTaskId() === taskId;
  }

  private loadTasks(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.api
      .getTasks()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (tasks) => {
          this.tasks.set(tasks);
        },
        error: () => {
          this.errorMessage.set('The API is offline. Start the backend and refresh the page.');
        }
      });
  }
}
