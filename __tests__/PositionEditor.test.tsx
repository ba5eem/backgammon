import React from 'react';
import { Settings } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { PositionEditor } from '../src/ui/training/PositionEditor';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock(
  'react-native/src/private/specs_DEPRECATED/modules/NativeSettingsManager',
  () => ({
    __esModule: true,
    default: { getConstants: () => ({ settings: {} }), setValues: jest.fn() },
  }),
);

test('only a legal position can be saved and loaded as an independent practice drill', async () => {
  const onDrill = jest.fn();
  const render = () => <PositionEditor onBack={() => {}} onDrill={onDrill} />;
  let view!: ReactTestRenderer;
  await act(async () => {
    view = create(render());
  });
  function button(label: string) {
    const control = view.root.findAll(
      node =>
        typeof node.props.onPress === 'function' &&
        (node.props.testID === label ||
          node.props.children?.props?.children === label),
    )[0];
    if (!control) throw new Error(`Missing control ${label}`);
    return control;
  }
  async function tap(label: string) {
    await act(async () => button(label).props.onPress());
  }
  try {
    await tap('point-6');
    await tap('Remove checker');
    expect(button('Save position').props.disabled).toBe(true);
    await tap('Add checker');
    await act(async () =>
      view.root
        .findAll(
          node =>
            node.props.accessibilityLabel === 'Position name' &&
            typeof node.props.onChangeText === 'function',
        )[0]
        .props.onChangeText('Opening study'),
    );
    await tap('Save position');
    await act(async () => view.unmount());
    await act(async () => {
      view = create(render());
    });
    await tap('Load Opening study');
    await tap('Practice position');
    expect(onDrill).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'custom',
        title: 'Opening study',
        dice: [3, 1],
        board: expect.any(Object),
      }),
    );
  } finally {
    await act(async () => view.unmount());
    Settings.set({ 'matchroom.practice.positions.v1': null });
  }
});
