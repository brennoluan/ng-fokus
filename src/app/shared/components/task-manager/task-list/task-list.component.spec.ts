import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TaskListComponent } from './task-list.component';

describe('TaskListComponent', () => {
  let component: TaskListComponent;
  let fixture: ComponentFixture<TaskListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskListComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskListComponent);
    component = fixture.componentInstance;
    component.taskItem = {
      uuid: '1',
      description: 'Test task',
      isActive: false,
    };
    fixture.detectChanges();
  });

  it('should create and toggle task active state on click', () => {
    const emitSpy = spyOn(component.onTaskClick, 'emit');

    component.onTaskListClick(component.taskItem);

    expect(component.taskItem.isActive).toBeTrue();
    expect(emitSpy).toHaveBeenCalledWith(component.taskItem);
  });
});
