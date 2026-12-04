import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgxAdapter } from './ngx-adapter';

describe('NgxAdapter', () => {
  let component: NgxAdapter;
  let fixture: ComponentFixture<NgxAdapter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NgxAdapter],
    }).compileComponents();

    fixture = TestBed.createComponent(NgxAdapter);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
