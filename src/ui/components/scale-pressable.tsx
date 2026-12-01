import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressScale } from '../motion';

type Props = PressableProps & {
  /** Style for the animated wrapper, e.g. flex or margins; the Pressable keeps `style`. */
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
};

/** A Pressable that shrinks slightly while held. */
export function ScalePressable({ containerStyle, scaleTo, onPressIn, onPressOut, ...rest }: Props) {
  const press = usePressScale(scaleTo);
  return (
    <Animated.View style={[containerStyle, press.style]}>
      <Pressable
        {...rest}
        onPressIn={(event) => {
          press.handlers.onPressIn();
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          press.handlers.onPressOut();
          onPressOut?.(event);
        }}
      />
    </Animated.View>
  );
}
