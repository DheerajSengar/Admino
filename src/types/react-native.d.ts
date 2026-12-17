declare module 'react-native' {
  import type { ComponentType, ReactNode } from 'react';

  export type ViewStyle = Record<string, unknown>;
  export type TextStyle = Record<string, unknown>;
  export type ImageStyle = Record<string, unknown>;
  export type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

  export type StyleProp<T> = T | false | null | undefined | ReadonlyArray<StyleProp<T>>;

  export interface PressableStateCallbackType {
    pressed: boolean;
    hovered?: boolean;
    focused?: boolean;
  }

  export interface ViewProps {
    children?: ReactNode;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityRole?: string;
    accessibilityLabel?: string;
    accessibilityLiveRegion?: 'none' | 'polite' | 'assertive';
    onMouseEnter?: () => void;
    onMouseLeave?: () => void;
  }

  export interface TextProps {
    children?: ReactNode;
    style?: StyleProp<TextStyle>;
    numberOfLines?: number;
    testID?: string;
  }

  export interface PressableProps {
    children?: ReactNode | ((state: PressableStateCallbackType) => ReactNode);
    style?: StyleProp<ViewStyle> | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
    onPress?: (event?: unknown) => void;
    onHoverIn?: () => void;
    onHoverOut?: () => void;
    onFocus?: () => void;
    onBlur?: () => void;
    disabled?: boolean;
    testID?: string;
    accessibilityRole?: string;
    accessibilityLabel?: string;
    accessibilityState?: {
      disabled?: boolean;
      selected?: boolean;
      checked?: boolean | 'mixed';
      busy?: boolean;
      expanded?: boolean;
    };
  }

  export interface TextInputProps {
    value?: string;
    defaultValue?: string;
    onChangeText?: (text: string) => void;
    placeholder?: string;
    placeholderTextColor?: string;
    secureTextEntry?: boolean;
    editable?: boolean;
    multiline?: boolean;
    numberOfLines?: number;
    autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
    autoComplete?: string;
    keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad' | 'url';
    style?: TextStyle | TextStyle[] | false | null | undefined;
    testID?: string;
    accessibilityLabel?: string;
    onFocus?: () => void;
    onBlur?: () => void;
    onSubmitEditing?: () => void;
  }

  export interface ScrollViewProps {
    children?: ReactNode;
    horizontal?: boolean;
    showsHorizontalScrollIndicator?: boolean;
    showsVerticalScrollIndicator?: boolean;
    style?: ViewStyle | ViewStyle[];
    contentContainerStyle?: ViewStyle | ViewStyle[];
    testID?: string;
  }

  export interface ImageProps {
    source: { uri: string } | number;
    style?: ImageStyle | ImageStyle[];
    accessibilityLabel?: string;
    testID?: string;
    onError?: () => void;
  }

  export interface ActivityIndicatorProps {
    size?: 'small' | 'large' | number;
    color?: string;
    testID?: string;
    accessibilityLabel?: string;
  }

  export const View: ComponentType<ViewProps>;
  export const Text: ComponentType<TextProps>;
  export const Pressable: ComponentType<PressableProps>;
  export const TextInput: ComponentType<TextInputProps>;
  export const ScrollView: ComponentType<ScrollViewProps>;
  export const Image: ComponentType<ImageProps>;
  export const ActivityIndicator: ComponentType<ActivityIndicatorProps>;

  export function useWindowDimensions(): {
    width: number;
    height: number;
    scale: number;
    fontScale: number;
  };

  export const StyleSheet: {
    create<T extends NamedStyles<T> | NamedStyles<Record<string, unknown>>>(styles: T): T;
  };
}

declare module 'react-native-web' {
  export * from 'react-native';
}
