import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { IndexedDbService } from '../../services/indexed-db.service';
import { TaskItem } from './task-item';
import { TaskManagerComponent } from './task-manager.component';

describe('TaskManagerComponent', () => {
  let component: TaskManagerComponent;
  let fixture: ComponentFixture<TaskManagerComponent>;
  let indexedDbMock: {
    listAllTasks: jasmine.Spy;
    addTask: jasmine.Spy;
    clearAllTasks: jasmine.Spy;
  };

  const initialTasks: TaskItem[] = [
    { uuid: '1', description: 'Task 1', isActive: false },
    { uuid: '2', description: 'Task 2', isActive: false },
  ];

  beforeEach(async () => {
    indexedDbMock = {
      listAllTasks: jasmine.createSpy('listAllTasks').and.returnValue(of(initialTasks)),
      addTask: jasmine.createSpy('addTask').and.callFake((task: TaskItem) => of(task)),
      clearAllTasks: jasmine.createSpy('clearAllTasks').and.returnValue(of(void 0)),
    };

    await TestBed.configureTestingModule({
      imports: [TaskManagerComponent],
      providers: [{ provide: IndexedDbService, useValue: indexedDbMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskManagerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load tasks on ngOnInit', () => {
    expect(component).toBeTruthy();
    expect(component.tasks).toEqual(initialTasks);
  });

  it('should show and cancel the task form', () => {
    component.onAddTaskClick();
    expect(component.hasShowForm).toBeTrue();

    component.onCancelBtnClick();
    expect(component.hasShowForm).toBeFalse();
  });

  it('should select a task when clicked', () => {
    component.onTaskListClick(initialTasks[0]);

    expect(component.taskItemSelected).toEqual(initialTasks[0]);
    expect(component.tasks[0].isActive).toBeTrue();
    expect(component.tasks[1].isActive).toBeFalse();
  });

  it('should save a new task and handle addTask errors', () => {
    const errorSpy = spyOn(console, 'error');
    component.hasShowForm = true;
    component.taskForm.setValue({ description: 'New Task' });

    component.onSaveTask();

    expect(indexedDbMock.addTask).toHaveBeenCalled();
    expect(component.tasks.some((t) => t.description === 'New Task')).toBeTrue();
    expect(component.hasShowForm).toBeFalse();

    indexedDbMock.addTask.and.returnValue(throwError(() => new Error('add err')));
    component.taskForm.setValue({ description: 'Fail Task' });
    component.onSaveTask();
    expect(errorSpy).toHaveBeenCalledWith('Erro ao salvar tarefa:', jasmine.any(Error));
  });

  it('should clear tasks and handle clearAllTasks errors', () => {
    const errorSpy = spyOn(console, 'error');
    component.taskItemSelected = initialTasks[0];

    component.onCleanTasksClick();

    expect(indexedDbMock.clearAllTasks).toHaveBeenCalled();
    expect(component.tasks).toEqual([]);
    expect(component.taskItemSelected).toBeNull();

    indexedDbMock.clearAllTasks.and.returnValue(
      throwError(() => new Error('clear err')),
    );
    component.onCleanTasksClick();
    expect(errorSpy).toHaveBeenCalledWith('Erro ao limpar tarefas:', jasmine.any(Error));
  });
});
