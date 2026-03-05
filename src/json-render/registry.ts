import type { ComponentRegistry } from '@json-render/react';
import * as Components from './components';

/**
 * Component registry for json-render
 * Maps component names to their React implementations
 */
export const registry: ComponentRegistry = {
  Card: Components.Card,
  Stack: Components.Stack,
  Grid: Components.Grid,
  Button: Components.Button,
  ButtonGroup: Components.ButtonGroup,
  Text: Components.Text,
  Heading: Components.Heading,
  List: Components.List,
  Metric: Components.Metric,
  Badge: Components.Badge,
  Alert: Components.Alert,
  Progress: Components.Progress,
  Divider: Components.Divider,
  Spacer: Components.Spacer,
};
