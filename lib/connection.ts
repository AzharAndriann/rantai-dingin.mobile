import { create } from 'zustand';

export const useConnection = create<{ disrupted: boolean }>(() => ({ disrupted: false }));
export function reportConnection(reachable: boolean) {
  if (useConnection.getState().disrupted !== !reachable)
    useConnection.setState({ disrupted: !reachable });
}
