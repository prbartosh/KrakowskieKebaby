import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { KEBAB_SHOPS } from '../data/dummyData'; // Reusing our data!

const MapScreen = () => {
    // Center on Kraków Main Square (Rynek Główny)
    const initialRegion = {
      latitude: 50.0614, 
      longitude: 19.9365,
      latitudeDelta: 0.05, // Zoom level optimized for city view
      longitudeDelta: 0.05,
    };
  
    return (
      <View style={styles.container}>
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
            />
          ))}
        </MapView>
      </View>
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