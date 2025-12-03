import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import MapView, { Marker, Callout } from 'react-native-maps';
import { KEBAB_SHOPS } from '../data/dummyData'; // Reusing our data!

const MapScreen = ({ navigation }) => {
    // Center on Kraków Main Square (Rynek Główny)
    const initialRegion = {
      latitude: 50.0614, 
      longitude: 19.9365,
      latitudeDelta: 0.05, // Zoom level optimized for city view
      longitudeDelta: 0.05,
    };
      const { colors } = useTheme();
  
    const handleMarkerPress = (shop) => {
      // Navigate to the Details screen defined in the parent stack
      // use getParent() to ensure we reach the Stack navigator that declares 'Details'
      const parentNav = navigation?.getParent ? navigation.getParent() : navigation;
      parentNav?.navigate?.('Details', { item: shop });
    };

    return (
      <SafeAreaView style={[{ flex: 1, backgroundColor: colors.background }]}> 
        <View style={[styles.container, { backgroundColor: colors.screenBackground }]}> 
          <MapView 
            style={styles.map} 
            initialRegion={initialRegion}
          >
          {KEBAB_SHOPS.map((shop) => (
            <Marker
              key={shop.id}
              coordinate={shop.location}
              title={shop.name}
              description={`Ocena: ${shop.rating} ⭐`} // Translated to Polish
              onPress={() => handleMarkerPress(shop)}
            >
              <Callout onPress={() => handleMarkerPress(shop)}>
                {/* Basic callout content; tapping it also opens details */}
                <View style={{ maxWidth: 200 }}>
                  <View>
                    {/* Title */}
                    <View>
                      {/* Using Text requires import; simple inline JSX works */}
                    </View>
                  </View>
                </View>
              </Callout>
            </Marker>
          ))}
          </MapView>
        </View>
      </SafeAreaView>
    );
  };

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  map: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  },
});

export default MapScreen;