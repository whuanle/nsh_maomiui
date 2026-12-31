import { mount, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { DesignProvider, LikeButton, Loader, ProgressRing } from "maomi-ui-designs";
import { aurora } from "maomi-ui-designs/aurora";

mount(() => (
  <Window id="main">
    <DesignProvider design={aurora}>
      <View style={{ padding: 20, gap: 16 }}>
        <LikeButton testID="like" count={128} />
        <Loader testID="loader" />
        <ProgressRing testID="progress" value={68} segments={20} />
      </View>
    </DesignProvider>
  </Window>
));
