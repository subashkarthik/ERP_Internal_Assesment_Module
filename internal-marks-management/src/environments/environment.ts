export const environment = {
  production: false,
  /**
   * Empty string uses Angular dev-server proxy (proxy.conf.json -> http://localhost:8080)
   * so browser requests avoid CORS issues without modifying the Spring Boot backend.
   * Change to 'http://localhost:8080' if CORS is enabled on the Spring Boot server.
   */
  apiBaseUrl: '',
  backendDisplayUrl: 'http://localhost:8080'
};
