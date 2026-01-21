import React, { useState, useEffect } from 'react';
import { 
    View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, 
    Alert, ActivityIndicator, Platform, Modal, FlatList 
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { brandAPI, menuAPI } from '../services/api';
import { Ionicons } from '@expo/vector-icons';

const EditBrandScreen = ({ route, navigation }) => {
    const { brand } = route.params;
    const { colors } = useTheme();
    const { state } = useAuth();
    
    // Brand Form State
    const [name, setName] = useState(brand.name);
    const [description, setDescription] = useState(brand.description || '');
    const [loading, setLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);

    // Products State
    const [products, setProducts] = useState([]);
    const [productsLoading, setProductsLoading] = useState(false);
    
    // Add Product Modal State
    const [modalVisible, setModalVisible] = useState(false);
    const [prodName, setProdName] = useState('');
    const [prodPrice, setProdPrice] = useState('');
    const [addingProduct, setAddingProduct] = useState(false);

    // Fetch products on mount
    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        setProductsLoading(true);
        try {
            const data = await menuAPI.getBrandProducts(brand.id, state.userToken);
            setProducts(data || []);
        } catch (error) {
            console.error("Failed to fetch products:", error);
        } finally {
            setProductsLoading(false);
        }
    };

    const seedDefaultProducts = async () => {
        const defaults = [
            { name: "Kebab w bułce (duży)", price: 28 },
            { name: "Kebab w bułce (mały)", price: 22 },
            { name: "Rollo (standard)", price: 25 },
            { name: "Rollo (gigant)", price: 35 },
            { name: "Kebab Pita", price: 26 },
            { name: "Kebab Box (frytki)", price: 24 },
            { name: "Kebab na talerzu", price: 38 },
            { name: "Frytki (porcja)", price: 12 },
            { name: "Ayran", price: 6 },
            { name: "Coca-Cola 0.5l", price: 9 },
        ];

        setProductsLoading(true);
        try {
            // Filter out already existing products by name
            const toAdd = defaults.filter(def => !products.some(p => p.name === def.name));
            
            if (toAdd.length === 0) {
                Alert.alert("Info", "Wszystkie domyślne produkty są już dodane.");
                return;
            }

            // Create products sequentially to avoid overloading or conflicts
            for (const item of toAdd) {
                await menuAPI.createProduct(brand.id, item.name, "", item.price, state.userToken);
            }
            
            await fetchProducts();
            Alert.alert("Sukces", `Dodano ${toAdd.length} przykładowych produktów!`);
        } catch (error) {
            console.error("Seeding error:", error);
            Alert.alert("Błąd", "Nie udało się dodać wszystkich produktów: " + error.message);
        } finally {
            setProductsLoading(false);
        }
    };

    const handleUpdate = async () => {
        if (!name.trim()) {
            Alert.alert("Błąd", "Nazwa marki jest wymagana.");
            return;
        }

        setLoading(true);
        try {
            await brandAPI.update(brand.id, name, description, state.userToken);
            if (route.params?.onGoBack) {
                route.params.onGoBack(`Marka "${name}" została zaktualizowana!`);
            }
            navigation.goBack();
        } catch (error) {
            console.error(error);
            Alert.alert("Błąd", "Nie udało się zaktualizować: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    const confirmDelete = () => {
        if (Platform.OS === 'web') {
            const confirmed = window.confirm(`Czy na pewno chcesz usunąć markę "${brand.name}"?`);
            if (confirmed) handleDelete();
        } else {
            Alert.alert(
                "Usuń Markę",
                `Czy na pewno chcesz usunąć markę "${brand.name}"?`,
                [
                    { text: "Anuluj", style: "cancel" },
                    { text: "Usuń", style: "destructive", onPress: handleDelete }
                ]
            );
        }
    };

    const handleDelete = async () => {
        setDeleteLoading(true);
        try {
            await brandAPI.delete(brand.id, state.userToken);
            if (route.params?.onGoBack) {
                route.params.onGoBack("Marka została usunięta.");
            }
            navigation.goBack();
        } catch (error) {
            Alert.alert("Błąd", "Nie udało się usunąć: " + error.message);
            setDeleteLoading(false);
        }
    };

    const handleAddProduct = async () => {
        if (!prodName.trim()) {
            Alert.alert("Błąd", "Nazwa produktu jest wymagana.");
            return;
        }
        if (!prodPrice.trim()) {
            Alert.alert("Błąd", "Cena bazowa jest wymagana.");
            return;
        }

        setAddingProduct(true);
        try {
            await menuAPI.createProduct(
                brand.id,
                prodName,
                "", 
                parseFloat(prodPrice),
                state.userToken
            );
            
            await fetchProducts();
            setModalVisible(false);
            setProdName('');
            setProdPrice('');
        } catch (error) {
            console.error(error);
            Alert.alert("Błąd", "Nie udało się dodać produktu: " + error.message);
        } finally {
            setAddingProduct(false);
        }
    };

    return (
        <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.content}>
                
                {/* --- Edit Brand Form --- */}
                <View style={[styles.card, { backgroundColor: colors.card, marginBottom: 20 }]}>
                    <Text style={[styles.sectionTitle, { color: colors.primary }]}>Edycja Danych</Text>
                    
                    <Text style={[styles.label, { color: colors.text }]}>Nazwa Marki</Text>
                    <TextInput
                        style={[styles.input, { borderColor: colors.muted, color: colors.text }]}
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Opis</Text>
                    <TextInput
                        style={[styles.input, styles.textArea, { borderColor: colors.muted, color: colors.text }]}
                        value={description}
                        onChangeText={setDescription}
                        multiline
                        numberOfLines={4}
                    />

                    <TouchableOpacity 
                        style={[styles.button, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
                        onPress={handleUpdate}
                        disabled={loading || deleteLoading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Zapisz Zmiany</Text>}
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.deleteButton, { borderColor: '#d32f2f' }]}
                        onPress={confirmDelete}
                        disabled={loading || deleteLoading}
                    >
                        {deleteLoading ? (
                            <ActivityIndicator color="#d32f2f" />
                        ) : (
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Ionicons name="trash-outline" size={20} color="#d32f2f" />
                                <Text style={[styles.deleteText, { color: '#d32f2f' }]}> Usuń Markę</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>

                {/* --- Products Section --- */}
                <View style={[styles.headerRow, { marginBottom: 10 }]}>
                    <Text style={[styles.sectionHeader, { color: colors.text }]}>Produkty Marki (Baza)</Text>
                    <View style={{ flexDirection: 'row' }}>
                        <TouchableOpacity onPress={seedDefaultProducts} style={{ marginRight: 15 }}>
                            <Ionicons name="flash-outline" size={28} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setModalVisible(true)}>
                            <Ionicons name="add-circle" size={32} color={colors.primary} />
                        </TouchableOpacity>
                    </View>
                </View>

                {productsLoading ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                ) : products.length === 0 ? (
                    <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
                        <Text style={{ color: colors.muted }}>Brak zdefiniowanych produktów.</Text>
                        <TouchableOpacity onPress={seedDefaultProducts} style={{ marginTop: 10 }}>
                             <Text style={{ color: colors.primary, fontWeight: 'bold' }}>+ Dodaj 10 przykładowych</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    products.map((item) => (
                        <View key={item.id} style={[styles.productItem, { backgroundColor: colors.card }]}>
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.productName, { color: colors.text }]}>{item.name}</Text>
                            </View>
                            <Text style={[styles.productPrice, { color: colors.cardText }]}>
                                {item.base_price} zł
                            </Text>
                        </View>
                    ))
                )}
                
                <View style={{ height: 40 }} /> 
            </View>

            {/* --- Add Product Modal --- */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>Nowy Produkt</Text>

                        <Text style={[styles.label, { color: colors.text, marginTop: 0 }]}>Nazwa</Text>
                        <TextInput
                            style={[styles.input, { borderColor: colors.muted, color: colors.text }]}
                            placeholder="np. Kebab Rollo"
                            placeholderTextColor={colors.muted}
                            value={prodName}
                            onChangeText={setProdName}
                        />

                        <Text style={[styles.label, { color: colors.text }]}>Cena Bazowa (PLN)</Text>
                        <TextInput
                            style={[styles.input, { borderColor: colors.muted, color: colors.text }]}
                            placeholder="np. 25.00"
                            placeholderTextColor={colors.muted}
                            value={prodPrice}
                            onChangeText={setProdPrice}
                            keyboardType="numeric"
                        />

                        <View style={styles.modalActions}>
                            <TouchableOpacity 
                                style={[styles.modalBtn, { borderColor: colors.muted, borderWidth: 1 }]}
                                onPress={() => setModalVisible(false)}
                            >
                                <Text style={{ color: colors.text }}>Anuluj</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                                onPress={handleAddProduct}
                                disabled={addingProduct}
                            >
                                {addingProduct ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={{ color: '#fff', fontWeight: 'bold' }}>Dodaj</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: 20 },
    card: {
        padding: 20,
        borderRadius: 15,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
    label: { fontSize: 14, fontWeight: '600', marginBottom: 5, marginTop: 10 },
    input: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 16 },
    textArea: { height: 80, textAlignVertical: 'top' },
    button: { padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 20 },
    buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
    deleteButton: { padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10, borderWidth: 1, backgroundColor: 'transparent' },
    deleteText: { fontSize: 16, fontWeight: 'bold' },
    
    // Products Section
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
    sectionHeader: { fontSize: 20, fontWeight: 'bold' },
    productItem: { flexDirection: 'row', padding: 15, borderRadius: 10, marginBottom: 10, alignItems: 'center', elevation: 1 },
    productName: { fontSize: 16, fontWeight: '600' },
    productPrice: { fontSize: 16, fontWeight: 'bold' },
    emptyCard: { padding: 20, borderRadius: 10, alignItems: 'center', borderStyle: 'dashed', borderWidth: 1, borderColor: '#ccc' },

    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalContent: { width: '100%', borderRadius: 15, padding: 20, elevation: 5 },
    modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
    modalActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, gap: 10 },
    modalBtn: { flex: 1, padding: 12, borderRadius: 8, alignItems: 'center' },
});

export default EditBrandScreen;