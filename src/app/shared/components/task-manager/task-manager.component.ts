import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { TaskListComponent } from './task-list/task-list.component';
import { TaskItem } from './task-item';
import { v4 as uuidv4 } from 'uuid';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { IndexedDbService } from '../../services/indexed-db.service';

@Component({
  selector: 'app-task-manager',
  standalone: true,
  imports: [CommonModule, TaskListComponent, ReactiveFormsModule],
  templateUrl: './task-manager.component.html',
  styleUrl: './task-manager.component.scss',
})
export class TaskManagerComponent implements OnInit {
  taskForm: FormGroup;
  hasShowForm = false;

  tasks: TaskItem[] = [];
  taskItemSelected: TaskItem | null = null;

  constructor(
    private fb: FormBuilder,
    private indexedDbService: IndexedDbService,
  ) {
    this.taskForm = this.fb.group({
      description: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.indexedDbService.listAllTasks().subscribe((tasks) => {
      this.tasks = tasks;
    });
  }

  onAddTaskClick(): void {
    this.hasShowForm = true;
    this.taskForm.reset();
  }

  onTaskListClick(taskItem: TaskItem): void {
    this.tasks = this.tasks.map((task: TaskItem) => ({
      ...task,
      isActive: task.uuid === taskItem.uuid ? true : false,
    }));

    this.taskItemSelected = taskItem;
  }

  onSaveTask(): void {
    const { description } = this.taskForm.value;

    const taskItem = {
      uuid: uuidv4(),
      description: description,
      isActive: false,
    };

    this.indexedDbService.addTask(taskItem).subscribe({
      next: () => {
        this.tasks.push(taskItem);
        this.hasShowForm = false;
      },
      error: (err) => console.error('Erro ao salvar tarefa:', err),
    });
  }

  onCleanTasksClick(): void {
    this.indexedDbService.clearAllTasks().subscribe({
      next: () => {
        this.tasks = [];
        this.taskItemSelected = null;
      },
      error: (err) => console.error('Erro ao limpar tarefas:', err),
    });
  }

  onCancelBtnClick(): void {
    this.hasShowForm = false;
  }
}
