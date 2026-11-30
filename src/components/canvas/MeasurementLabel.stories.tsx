import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { MeasurementLabel } from './MeasurementLabel';
import type { MeasurementState } from '../../hooks/useMeasurementLabel';
import { formatLength } from '../../lib/format/measure';

const meta: Meta<typeof MeasurementLabel> = {
  title: 'Canvas / MeasurementLabel',
  component: MeasurementLabel,
  parameters: {
    layout: 'centered',
  },
};
export default meta;

function MeasurementLabelDemo({ state }: { state: MeasurementState }) {
  return (
    <div className="relative bg-canvas-2d" style={{ width: 600, height: 400 }}>
      <MeasurementLabel
        state={state}
        startPoint={{ x: 100, y: 100 }}
        currentPoint={{ x: 300, y: 200 }}
        midPoint={{ x: 200, y: 150 }}
        distanceFormatted={formatLength(2683, { unit: 'mm' })}
      />
    </div>
  );
}

export const Measuring: StoryObj = {
  name: 'Đang đo',
  render: () => <MeasurementLabelDemo state="measuring" />,
};

export const Committed: StoryObj = {
  name: 'Đã xác nhận',
  render: () => <MeasurementLabelDemo state="committed" />,
};
