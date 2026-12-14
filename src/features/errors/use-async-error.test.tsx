import { render, screen } from '@testing-library/react-native';
import { Component, useEffect, type PropsWithChildren } from 'react';
import { Text } from 'react-native';

import { useAsyncError } from './use-async-error';

class Boundary extends Component<PropsWithChildren, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    return this.state.error ? <Text>Caught: {this.state.error.message}</Text> : this.props.children;
  }
}

function Loader({ load }: { load: () => Promise<string> }) {
  const fail = useAsyncError();
  useEffect(() => {
    load().catch(fail);
  }, [load, fail]);
  return <Text>Loading</Text>;
}

describe('useAsyncError', () => {
  it('hands a failed load to the error boundary', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await render(
      <Boundary>
        <Loader load={() => Promise.reject(new Error('disk full'))} />
      </Boundary>,
    );
    expect(await screen.findByText('Caught: disk full')).toBeTruthy();
  });

  it('wraps non-Error values', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await render(
      <Boundary>
        <Loader load={() => Promise.reject('nope')} />
      </Boundary>,
    );
    expect(await screen.findByText('Caught: nope')).toBeTruthy();
  });
});
