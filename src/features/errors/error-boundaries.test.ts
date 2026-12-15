import { isOpenInAnotherTab } from './error-boundaries';

describe('isOpenInAnotherTab', () => {
  it('recognises the browser refusing a second tab the database', () => {
    const error = new Error(
      "Failed to execute 'createSyncAccessHandle' on 'FileSystemFileHandle': Access Handles cannot be created if there is another open Access Handle or Writable stream associated with the same file.",
    );
    expect(isOpenInAnotherTab(error)).toBe(true);
  });

  it('leaves other errors alone', () => {
    expect(isOpenInAnotherTab(new Error('disk full'))).toBe(false);
  });
});
