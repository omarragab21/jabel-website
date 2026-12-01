export const createCustomerInfo = () => ({
  name: '',
  phone: '',
  email: '',
  country: '',
  city: '',
  region: '',
  country_id: null,
  city_id: null,
  address: '',
  building: '',
  floor: '',
  notes: '',
});

export const createNewAddressForm = () => ({
  name: '',
  full_name: '',
  city: '',
  country_id: null,
  city_id: null,
  phone: '',
  address: '',
  is_default: false,
});

export const createCheckoutSettings = () => ({
  enable_city_shipping: false,
  use_city_specific_rates: false,
  default_city_shipping_rate: 0,
});
