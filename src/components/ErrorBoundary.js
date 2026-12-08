// ErrorBoundary.js — part of PlateWise PH (moved out of App.js).

import React from 'react';
import { Alert, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

import { PrimaryButton, T } from './ui';
import { clearStep, markStep } from '../storage';
import { C, MONO, styles } from '../theme';

// ============================================================================
//  ERROR SAFETY NET
// ============================================================================
/** Shows a JavaScript error on screen instead of closing the app. */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    markStep(`screen error: ${String(error?.message || error)}`);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <SafeAreaView style={[styles.fill, { padding: 24, justifyContent: 'center' }]}>
        <Feather name="alert-triangle" size={34} color={C.red} />
        <T w="b" style={{ fontSize: 22, marginTop: 12 }}>
          Something went wrong
        </T>
        <T style={[styles.sub, { marginTop: 8 }]}>Please send this message to the developers:</T>
        <Text selectable style={[styles.footnote, { fontFamily: MONO, marginTop: 10, color: C.body }]}>
          {String(this.state.error?.message || this.state.error)}
        </Text>
        <PrimaryButton
          label="Back to the app"
          arrow={false}
          style={{ marginTop: 24 }}
          onPress={() => {
            clearStep();
            this.setState({ error: null });
          }}
        />
      </SafeAreaView>
    );
  }
}

// Uncaught JavaScript errors close a release app; show them instead.
if (global.ErrorUtils?.setGlobalHandler) {
  global.ErrorUtils.setGlobalHandler((error, isFatal) => {
    const msg = String(error?.message || error);
    markStep(`app error: ${msg}`);
    Alert.alert(isFatal ? 'PlateWise hit an error' : 'Something went wrong', msg);
  });
}
