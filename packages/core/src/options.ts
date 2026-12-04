export interface IEventOptions {
  eventSource: string;
}

export class EventOptions implements IEventOptions {
  public readonly eventSource: string;

  constructor(options: IEventOptions) {
    this.eventSource = options.eventSource;
  }
}


