import React, { useState, useEffect, useCallback } from 'react';
import { 
    View, Text, StyleSheet, ScrollView, TouchableOpacity, 
    ActivityIndicator, Modal, TextInput, FlatList, Alert 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { restaurantAPI, menuAPI } from '../services/api';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

const STORAGE_KEY_PREFIX = 'local_menu_v1_';

const ManageMenuScreen = ({ route, navigation }) => {
    const { kebabPoint } = route.params;
    const { colors } = useTheme();
    const { state } = useAuth();

    const [loading, setLoading] = useState(true);
    const [importing, setImporting] = useState(false);
    const [menuId, setMenuId] = useState(null);
    const [categories, setCategories] = useState([]);
    
    // Add Item Modal State
    const [modalVisible, setModalVisible] = useState(false);
    const [isNewProduct, setIsNewProduct] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState(null);
    
    // Form Data
    const [productName, setProductName] = useState('');
    const [productDesc, setProductDesc] = useState('');
    const [price, setPrice] = useState('');
    const [selectedProduct, setSelectedProduct] = useState(null);
    
    // Brand Products (for selection)
    const [brandProducts, setBrandProducts] = useState([]);
    const [showProductPicker, setShowProductPicker] = useState(false);

    // New Category State
    const [showAddCategory, setShowAddCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    // Change Menu Modal State
    const [isMenuModalVisible, setIsMenuModalVisible] = useState(false);
    const [brandMenus, setBrandMenus] = useState([]);
    const [newMenuName, setNewMenuName] = useState('');

    // Tags State
    const [tags, setTags] = useState('');

    // --- INITIALIZATION ---

    const initMenu = async () => {
        setLoading(true);
        try {
            const storageKey = `${STORAGE_KEY_PREFIX}${kebabPoint.id}`;
            const storedData = await AsyncStorage.getItem(storageKey);

            if (storedData) {
                const parsed = JSON.parse(storedData);
                setMenuId(parsed.menuId);
                setCategories(parsed.categories || []);
            } else {
                // Check if kebabPoint already has a menu
                if (kebabPoint.menu_id) {
                    // Kebab point already has a menu assigned
                    setMenuId(kebabPoint.menu_id);
                    setCategories([]);
                    await saveToStorage(kebabPoint.menu_id, []);
                } else {
                    // Try to find existing menu for the brand
                    try {
                        const existingMenus = await menuAPI.getMenusByBrand(kebabPoint.brand_id, state.userToken);
                        if (existingMenus && existingMenus.length > 0) {
                            // Use the first existing menu
                            const existingMenu = existingMenus[0];
                            setMenuId(existingMenu.id);
                            setCategories(existingMenu.categories || []);
                            await saveToStorage(existingMenu.id, existingMenu.categories || []);
                        } else {
                            // No existing menu, create a new one
                            const createdMenu = await menuAPI.createMenu(
                                kebabPoint.brand_id, 
                                `Menu ${kebabPoint.name}`, 
                                state.userToken
                            );
                            
                            setMenuId(createdMenu.id);
                            setCategories([]);
                            await saveToStorage(createdMenu.id, []);
                        }
                    } catch (fetchError) {
                        // If fetching existing menus fails, try to create a new one
                        console.error("Failed to fetch existing menus:", fetchError);
                        try {
                            const createdMenu = await menuAPI.createMenu(
                                kebabPoint.brand_id, 
                                `Menu ${kebabPoint.name}`, 
                                state.userToken
                            );
                            
                            setMenuId(createdMenu.id);
                            setCategories([]);
                            await saveToStorage(createdMenu.id, []);
                        } catch (createError) {
                            Alert.alert("Błąd", "Nie udało się pobrać lub stworzyć menu.");
                            throw createError;
                        }
                    }
                }
            }
        } catch (error) {
            console.error("Init Menu Error:", error);
            Alert.alert("Błąd", "Problem z inicjalizacją menu.");
        } finally {
            setLoading(false);
        }
    };

    const saveToStorage = async (currMenuId, currCats) => {
        try {
            const storageKey = `${STORAGE_KEY_PREFIX}${kebabPoint.id}`;
            const data = {
                menuId: currMenuId,
                categories: currCats,
                timestamp: Date.now()
            };
            await AsyncStorage.setItem(storageKey, JSON.stringify(data));
        } catch (e) {
            console.error("Failed to save local menu:", e);
        }
    };

    useFocusEffect(
        useCallback(() => {
            initMenu();
        }, [])
    );

    const fetchBrandProducts = async () => {
        try {
            const products = await menuAPI.getBrandProducts(kebabPoint.brand_id, state.userToken);
            setBrandProducts(products || []);
            return products || [];
        } catch (error) {
            console.error("Failed to fetch products:", error);
            return [];
        }
    };

    // --- BULK IMPORT FROM BRAND ---

    const importFromBrand = async () => {
        Alert.alert(
            "Import Produktów",
            "Czy chcesz pobrać wszystkie produkty z Marki i dodać je do menu? Stworzymy kategorie 'Dania' i 'Napoje'.",
            [
                { text: "Anuluj", style: "cancel" },
                { text: "Importuj", onPress: executeImport }
            ]
        );
    };

    const executeImport = async () => {
        setImporting(true);
        try {
            // 1. Get Products
            const bProducts = await fetchBrandProducts();
            if (bProducts.length === 0) {
                Alert.alert("Info", "Marka nie ma zdefiniowanych żadnych produktów.");
                setImporting(false);
                return;
            }

            // 2. Ensure Categories Exist (Dania, Napoje)
            // Backend prevents duplicate names globally (suspected). We append MenuID to make it unique.
            let localCats = [...categories];
            
            const ensureCategory = async (baseName) => {
                // Try to find locally first
                let cat = localCats.find(c => c.name.startsWith(baseName));
                
                if (!cat) {
                    try {
                        const uniqueName = `${baseName} ${kebabPoint.id}`; // e.g. "Dania 15"
                        // Creating unique category
                        const newCat = await menuAPI.createCategory(menuId, uniqueName, state.userToken);
                        
                        cat = { ...newCat, menu_items: [] };
                        localCats.push(cat);
                        // Save immediately to avoid losing it if loop crashes
                        setCategories([...localCats]); 
                        await saveToStorage(menuId, localCats);
                        
                    } catch (e) {
                        console.error(`Failed to create category ${baseName}:`, e);
                        Alert.alert("Błąd", `Nie udało się utworzyć kategorii '${baseName}'. Backend zwrócił: ${e.message}`);
                        return null;
                    }
                }
                return cat;
            };

            const catDania = await ensureCategory("Dania");
            const catNapoje = await ensureCategory("Napoje");

            if (!catDania && !catNapoje) {
                setImporting(false);
                return;
            }

            // 3. Loop and Add Items
            let addedCount = 0;
            const drinkKeywords = ['cola', 'fanta', 'sprite', 'woda', 'napój', 'ayran', 'pepsi', '7up', 'sok'];

            for (const prod of bProducts) {
                // Check if item already exists in ANY category to prevent duplicates
                const exists = localCats.some(c => c.menu_items?.some(i => i.product?.name === prod.name));
                if (exists) continue;

                // Decide category
                const isDrink = drinkKeywords.some(k => prod.name.toLowerCase().includes(k));
                const targetCat = isDrink ? catNapoje : catDania;

                if (!targetCat) continue;

                try {
                    const newItem = await menuAPI.addMenuItem(
                        targetCat.id,
                        prod.id,
                        prod.base_price,
                        [],
                        state.userToken
                    );
                    
                    // Update local structure
                    targetCat.menu_items.push({
                        ...newItem,
                        product: prod
                    });
                    addedCount++;
                } catch (err) {
                    console.error(`Failed to import ${prod.name}:`, err);
                }
            }

            // 4. Save and Finish
            setCategories(localCats);
            await saveToStorage(menuId, localCats);
            
            Alert.alert("Sukces", `Zaimportowano ${addedCount} pozycji do menu!`);

        } catch (error) {
            console.error("Import error:", error);
            Alert.alert("Błąd", "Wystąpił błąd podczas importu.");
        } finally {
            setImporting(false);
        }
    };

    // --- ACTIONS ---

    const handleAddCategory = async () => {
        if (!newCategoryName.trim()) return;
        if (!menuId) return;
        
        try {
            const newCat = await menuAPI.createCategory(menuId, newCategoryName, state.userToken);
            
            const newCatObj = { ...newCat, menu_items: [] };
            const updatedCategories = [...categories, newCatObj];
            
            setCategories(updatedCategories);
            await saveToStorage(menuId, updatedCategories);

            setNewCategoryName('');
            setShowAddCategory(false);
        } catch (error) {
            console.error("Add Category Error:", error);
            if (error.message && error.message.includes("already exists")) {
                 Alert.alert("Info", "Kategoria o tej nazwie już istnieje.");
            } else {
                 Alert.alert("Błąd", `Nie udało się dodać kategorii: ${error.message}`);
            }
        }
    };

    const handleDeleteCategory = async (categoryId) => {
        Alert.alert(
            "Usuń Kategorię", 
            "Czy na pewno chcesz usunąć tę kategorię wraz z zawartością?",
            [
                { text: "Anuluj", style: "cancel" },
                { 
                    text: "Usuń", 
                    style: "destructive", 
                    onPress: async () => {
                        const updatedCategories = categories.filter(c => c.id !== categoryId);
                        setCategories(updatedCategories);
                        await saveToStorage(menuId, updatedCategories);

                        try {
                            await menuAPI.deleteCategory(categoryId, state.userToken);
                        } catch (error) {
                            console.error("Delete cat failed remotely:", error);
                        }
                    } 
                }
            ]
        );
    };

    const openAddItem = async (category) => {
        setSelectedCategory(category);
        setModalVisible(true);
        if (brandProducts.length === 0) {
            await fetchBrandProducts();
        }
    };

    const handleAddItem = async () => {
        if (!price) {
            Alert.alert("Błąd", "Podaj cenę.");
            return;
        }

        let finalProductId = selectedProduct?.id;

        try {
            if (isNewProduct) {
                if (!productName.trim()) {
                    Alert.alert("Błąd", "Podaj nazwę produktu.");
                    return;
                }
                const newProduct = await menuAPI.createProduct(
                    kebabPoint.brand_id, 
                    productName, 
                    productDesc, 
                    parseFloat(price), 
                    state.userToken
                );
                finalProductId = newProduct.id;
            } else {
                if (!finalProductId) {
                    Alert.alert("Błąd", "Wybierz produkt.");
                    return;
                }
            }

            const tagsArray = tags.split(' ').filter(tag => tag.trim() !== '');

            const newItem = await menuAPI.addMenuItem(
                selectedCategory.id,
                finalProductId,
                parseFloat(price),
                tagsArray,
                state.userToken
            );

            const productDetails = isNewProduct 
                ? { name: productName, description: productDesc } 
                : selectedProduct;
            
            const updatedCategories = categories.map(cat => {
                if (cat.id === selectedCategory.id) {
                    return {
                        ...cat,
                        menu_items: [...(cat.menu_items || []), { ...newItem, product: productDetails }]
                    };
                }
                return cat;
            });

            setCategories(updatedCategories);
            await saveToStorage(menuId, updatedCategories);

            setModalVisible(false);
            resetForm();

        } catch (error) {
            console.error("Failed to add item:", error);
            Alert.alert("Błąd", `Nie udało się dodać pozycji: ${error.message}`);
        }
    };

    const handleDeleteItem = async (itemId, categoryId) => {
        Alert.alert(
            "Usuń", "Usunąć pozycję?",
            [
                { text: "Nie", style: "cancel" },
                { text: "Tak", style: "destructive", onPress: async () => {
                    const updatedCategories = categories.map(cat => {
                        if (cat.id === categoryId) {
                            return {
                                ...cat,
                                menu_items: cat.menu_items.filter(item => item.id !== itemId)
                            };
                        }
                        return cat;
                    });
                    setCategories(updatedCategories);
                    await saveToStorage(menuId, updatedCategories);
            
                    try {
                        await menuAPI.deleteMenuItem(itemId, state.userToken);
                    } catch (error) {
                        console.error("Delete item failed remotely:", error);
                    }
                }}
            ]
        );
    };

    const resetForm = () => {
        setProductName('');
        setProductDesc('');
        setPrice('');
        setTags('');
        setSelectedProduct(null);
        setIsNewProduct(false);
    };

    const openMenuModal = async () => {
        try {
            const menus = await menuAPI.getMenusByBrand(kebabPoint.brand_id, state.userToken);
            setBrandMenus(menus || []);
            setIsMenuModalVisible(true);
        } catch (error) {
            Alert.alert("Błąd", "Nie udało się pobrać listy menu.");
        }
    };

    const handleCreateMenu = async () => {
        if (!newMenuName.trim()) {
            Alert.alert("Błąd", "Wprowadź nazwę nowego menu.");
            return;
        }
        try {
            const newMenu = await menuAPI.createMenu(kebabPoint.brand_id, newMenuName, state.userToken);
            setBrandMenus([...brandMenus, newMenu]);
            setNewMenuName('');
        } catch (error) {
            Alert.alert("Błąd", "Nie udało się utworzyć menu.");
        }
    };

    const handleLinkMenu = async (selectedMenuId) => {
        try {
            await restaurantAPI.linkMenuToKebabPoint(kebabPoint.id, selectedMenuId, state.userToken);
            await AsyncStorage.removeItem(`${STORAGE_KEY_PREFIX}${kebabPoint.id}`);
            setIsMenuModalVisible(false);
            initMenu();
        } catch (error) {
            Alert.alert("Błąd", "Nie udało się podlinkować menu.");
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.center, { backgroundColor: colors.background }]}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <ScrollView contentContainerStyle={styles.content}>
                
                {/* Header Row */}
                <View style={[styles.headerRow, { marginBottom: 20 }]}>
                    <Text style={[styles.header, { color: colors.text, marginBottom: 0, flex: 1 }]}>
                        Menu: <Text style={{fontWeight: 'bold', color: colors.primary}}>{kebabPoint.name}</Text>
                    </Text>
                    
                    {/* Change Menu Button */}
                    <TouchableOpacity onPress={openMenuModal} style={{ marginRight: 15 }}>
                        <Ionicons name="swap-horizontal-outline" size={32} color={colors.primary} />
                    </TouchableOpacity>

                </View>

                {categories.length === 0 && (
                    <View style={styles.emptyContainer}>
                        <Text style={{ textAlign: 'center', color: colors.muted, marginBottom: 20 }}>
                            Menu jest puste.
                        </Text>
                    </View>
                )}

                {/* Categories & Items */}
                {categories.map((category) => (
                    <View key={category.id} style={[styles.categoryCard, { backgroundColor: colors.card }]}>
                        <View style={styles.categoryHeader}>
                            <Text style={[styles.categoryTitle, { color: colors.text }]}>{category.name}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <TouchableOpacity onPress={() => openAddItem(category)} style={{ marginRight: 15 }}>
                                    <Ionicons name="add-circle" size={28} color={colors.primary} />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => handleDeleteCategory(category.id)}>
                                    <Ionicons name="trash-outline" size={24} color="#d32f2f" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Items List */}
                        {category.menu_items && category.menu_items.length > 0 ? (
                            category.menu_items.map((item) => (
                                <View key={item.id} style={styles.menuItem}>
                                    <View style={{flex: 1}}>
                                        <Text style={[styles.itemName, { color: colors.text }]}>
                                            {item.product?.name || 'Produkt'}
                                        </Text>
                                        {item.product?.description ? (
                                            <Text style={[styles.itemDesc, { color: colors.muted }]}>
                                                {item.product.description}
                                            </Text>
                                        ) : null}
                                    </View>
                                    <Text style={[styles.itemPrice, { color: colors.primary }]}>
                                        {parseFloat(item.price).toFixed(2)} zł
                                    </Text>
                                    <TouchableOpacity 
                                        style={{ marginLeft: 10 }}
                                        onPress={() => handleDeleteItem(item.id, category.id)}
                                    >
                                        <Ionicons name="trash-outline" size={20} color="#d32f2f" />
                                    </TouchableOpacity>
                                </View>
                            ))
                        ) : (
                            <Text style={{ color: colors.muted, fontStyle: 'italic', marginTop: 5 }}>
                                Pusta kategoria.
                            </Text>
                        )}
                    </View>
                ))}

                {/* Add Category Section */}
                <View style={[styles.categoryCard, { backgroundColor: colors.card, borderStyle: 'dashed', borderWidth: 1, borderColor: colors.muted }]}>
                    {!showAddCategory ? (
                        <TouchableOpacity 
                            style={{ alignItems: 'center', padding: 10 }}
                            onPress={() => setShowAddCategory(true)}
                        >
                            <Ionicons name="add" size={24} color={colors.muted} />
                            <Text style={{ color: colors.muted }}>Dodaj Kategorię</Text>
                        </TouchableOpacity>
                    ) : (
                        <View>
                            <TextInput 
                                style={[styles.input, { color: colors.text, borderColor: colors.muted }]}
                                placeholder="Nazwa (np. Kebab, Napoje)"
                                placeholderTextColor={colors.muted}
                                value={newCategoryName}
                                onChangeText={setNewCategoryName}
                                autoFocus
                            />
                            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 }}>
                                <TouchableOpacity 
                                    style={[styles.smallBtn, { marginRight: 10 }]} 
                                    onPress={() => setShowAddCategory(false)}
                                >
                                    <Text style={{ color: colors.muted }}>Anuluj</Text>
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={[styles.smallBtn, { backgroundColor: colors.primary }]}
                                    onPress={handleAddCategory}
                                >
                                    <Text style={{ color: '#fff' }}>Dodaj</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>
            </ScrollView>

            {/* Add Item Modal */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>
                            Dodaj do: {selectedCategory?.name}
                        </Text>

                        {/* Toggle Existing vs New */}
                        <View style={styles.toggleRow}>
                            <TouchableOpacity 
                                style={[styles.toggleBtn, !isNewProduct && { backgroundColor: colors.primary }]}
                                onPress={() => setIsNewProduct(false)}
                            >
                                <Text style={{ color: !isNewProduct ? '#fff' : colors.text }}>Wybierz z listy</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={[styles.toggleBtn, isNewProduct && { backgroundColor: colors.primary }]}
                                onPress={() => setIsNewProduct(true)}
                            >
                                <Text style={{ color: isNewProduct ? '#fff' : colors.text }}>Stwórz nowy</Text>
                            </TouchableOpacity>
                        </View>

                        {isNewProduct ? (
                            <>
                                <TextInput
                                    style={[styles.input, { color: colors.text, borderColor: colors.muted }]}
                                    placeholder="Nazwa produktu"
                                    placeholderTextColor={colors.muted}
                                    value={productName}
                                    onChangeText={setProductName}
                                />
                                <TextInput
                                    style={[styles.input, { color: colors.text, borderColor: colors.muted }]}
                                    placeholder="Opis (opcjonalnie)"
                                    placeholderTextColor={colors.muted}
                                    value={productDesc}
                                    onChangeText={setProductDesc}
                                />
                            </>
                        ) : (
                            <View>
                                <TouchableOpacity 
                                    style={[styles.input, { justifyContent: 'center', borderColor: colors.muted }]}
                                    onPress={() => setShowProductPicker(true)}
                                >
                                    <Text style={{ color: selectedProduct ? colors.text : colors.muted }}>
                                        {selectedProduct ? selectedProduct.name : "Wybierz produkt..."}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        <TextInput
                            style={[styles.input, { color: colors.text, borderColor: colors.muted }]}
                            placeholder="Cena (PLN)"
                            placeholderTextColor={colors.muted}
                            value={price}
                            onChangeText={setPrice}
                            keyboardType="numeric"
                        />
                        
                        <TextInput
                            style={[styles.input, { color: colors.text, borderColor: colors.muted }]}
                            placeholder="Tagi (oddzielone spacją)"
                            placeholderTextColor={colors.muted}
                            value={tags}
                            onChangeText={setTags}
                        />

                        <View style={styles.modalActions}>
                            <TouchableOpacity 
                                style={[styles.modalBtn, { borderColor: colors.muted, borderWidth: 1 }]}
                                onPress={() => { setModalVisible(false); resetForm(); }}
                            >
                                <Text style={{ color: colors.text }}>Anuluj</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                                onPress={handleAddItem}
                            >
                                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Dodaj</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Product Picker Modal (Nested) */}
            <Modal
                visible={showProductPicker}
                animationType="fade"
                transparent={true}
                onRequestClose={() => setShowProductPicker(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.card, maxHeight: '80%' }]}>
                         <Text style={[styles.modalTitle, { color: colors.text }]}>Wybierz Produkt</Text>
                         <FlatList 
                            data={brandProducts}
                            keyExtractor={(item) => item.id.toString()}
                            renderItem={({ item }) => (
                                <TouchableOpacity 
                                    style={styles.pickerItem}
                                    onPress={() => {
                                        setSelectedProduct(item);
                                        if (item.base_price && !price) setPrice(item.base_price.toString());
                                        setShowProductPicker(false);
                                    }}
                                >
                                    <Text style={[styles.pickerItemText, { color: colors.text }]}>{item.name}</Text>
                                </TouchableOpacity>
                            )}
                            ListEmptyComponent={<Text style={{ padding: 20, color: colors.muted }}>Brak produktów. Stwórz nowy.</Text>}
                         />
                         <TouchableOpacity 
                            style={{ padding: 15, alignItems: 'center' }}
                            onPress={() => setShowProductPicker(false)}
                        >
                            <Text style={{ color: colors.primary }}>Zamknij</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Change Menu Modal */}
            <Modal
                visible={isMenuModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setIsMenuModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>Zmień lub Stwórz Menu</Text>

                        <FlatList
                            data={brandMenus}
                            keyExtractor={(item) => item.id.toString()}
                            renderItem={({ item }) => (
                                <TouchableOpacity 
                                    style={styles.pickerItem}
                                    onPress={() => handleLinkMenu(item.id)}
                                >
                                    <Text style={[styles.pickerItemText, { color: colors.text }]}>{item.name}</Text>
                                </TouchableOpacity>
                            )}
                            ListEmptyComponent={<Text style={{ padding: 20, color: colors.muted }}>Brak menu dla tej marki.</Text>}
                        />

                        <View style={{ marginTop: 20 }}>
                            <TextInput
                                style={[styles.input, { color: colors.text, borderColor: colors.muted }]}
                                placeholder="Nazwa nowego menu"
                                placeholderTextColor={colors.muted}
                                value={newMenuName}
                                onChangeText={setNewMenuName}
                            />
                            <TouchableOpacity
                                style={[styles.modalBtn, { backgroundColor: colors.primary, marginTop: 10 }]}
                                onPress={handleCreateMenu}
                            >
                                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Stwórz i Użyj</Text>
                            </TouchableOpacity>
                        </View>
                        
                        <TouchableOpacity 
                            style={{ padding: 15, alignItems: 'center', marginTop: 10 }}
                            onPress={() => setIsMenuModalVisible(false)}
                        >
                            <Text style={{ color: colors.primary }}>Anuluj</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { justifyContent: 'center', alignItems: 'center' },
    content: { padding: 20 },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    header: { fontSize: 20 },
    categoryCard: {
        padding: 15,
        borderRadius: 12,
        marginBottom: 15,
        elevation: 2,
    },
    categoryHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        paddingBottom: 5,
    },
    categoryTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    itemName: { fontSize: 16, fontWeight: '500' },
    itemDesc: { fontSize: 12, marginTop: 2 },
    itemPrice: { fontSize: 16, fontWeight: 'bold' },
    input: {
        borderWidth: 1,
        borderRadius: 8,
        padding: 10,
        fontSize: 16,
        marginBottom: 10,
    },
    smallBtn: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 6,
    },
    button: {
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
    },
    emptyContainer: {
        alignItems: 'center',
        padding: 30,
        backgroundColor: 'rgba(0,0,0,0.03)',
        borderRadius: 15,
        marginBottom: 20
    },
    bigImportBtn: {
        backgroundColor: '#1976d2',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 30,
    },
    bigImportBtnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16
    },
    
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        borderRadius: 15,
        padding: 20,
        elevation: 5,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 15,
        textAlign: 'center',
    },
    toggleRow: {
        flexDirection: 'row',
        marginBottom: 15,
        borderRadius: 8,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#ddd',
    },
    toggleBtn: {
        flex: 1,
        padding: 10,
        alignItems: 'center',
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
        gap: 10,
    },
    modalBtn: {
        flex: 1,
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    pickerItem: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    pickerItemText: { fontSize: 16 },
});

export default ManageMenuScreen;