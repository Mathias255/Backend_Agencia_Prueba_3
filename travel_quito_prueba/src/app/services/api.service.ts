import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);
  private baseUrl = 'http://localhost:8080';

  // Save/Get JWT Token
  setToken(token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
    }
  }

  getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  }

  // Save/Get Role and User Info
  setRole(rol: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('rol', rol);
    }
  }

  getRole(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('rol');
    }
    return null;
  }

  setUsername(username: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('username', username);
    }
  }

  getUsername(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('username');
    }
    return null;
  }

  clearSession(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('rol');
      localStorage.removeItem('username');
    }
  }

  // Auth REST Request
  login(credentials: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/auth/login`, credentials);
  }

  // Get Packages (Catalog)
  getPaquetes(): Observable<any[]> {
    const token = this.getToken();
    let headers = new HttpHeaders();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return this.http.get<any[]>(`${this.baseUrl}/paquetes`, { headers });
  }

  // Create Booking
  crearReserva(reservaData: any): Observable<any> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    return this.http.post(`${this.baseUrl}/reservas`, reservaData, { headers });
  }

  // Query Agent Bookings via SOAP WS-Security
  getReservasPorAgenteSoap(agenteId: number, passwordAgente: string): Promise<any[]> {
    const url = `${this.baseUrl}/ws/reservas`; // SOAP servlet mapping: /ws/* with bean name 'reservas'
    
    // Construct WS-Security XML
    const soapEnvelope = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:res="http://example.org/reservas">
   <soapenv:Header>
      <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
         <wsse:UsernameToken>
            <wsse:Username>agente</wsse:Username>
            <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordText">${passwordAgente}</wsse:Password>
         </wsse:UsernameToken>
      </wsse:Security>
   </soapenv:Header>
   <soapenv:Body>
      <res:GetReservasAgenteRequest>
         <res:agenteId>${agenteId}</res:agenteId>
      </res:GetReservasAgenteRequest>
   </soapenv:Body>
</soapenv:Envelope>`;

    const headers = new HttpHeaders({
      'Content-Type': 'text/xml;charset=UTF-8',
      'SOAPAction': ''
    });

    return new Promise((resolve, reject) => {
      this.http.post(url, soapEnvelope, { headers, responseType: 'text' }).subscribe({
        next: (xmlResponse) => {
          try {
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlResponse, 'text/xml');
            
            // Check for SOAP Faults first
            const faultString = xmlDoc.getElementsByTagName('faultstring')[0]?.textContent;
            if (faultString) {
              reject(new Error(faultString));
              return;
            }

            const reservaNodes = xmlDoc.getElementsByTagNameNS('http://example.org/reservas', 'reserva');
            // Fallback to tags without namespace if needed
            const nodes = reservaNodes.length > 0 ? reservaNodes : xmlDoc.getElementsByTagName('reserva');
            
            const list: any[] = [];
            for (let i = 0; i < nodes.length; i++) {
              const node = nodes[i];
              const id = node.getElementsByTagNameNS('*', 'id')[0]?.textContent || node.getElementsByTagName('id')[0]?.textContent || '';
              const fecha = node.getElementsByTagNameNS('*', 'fechaReserva')[0]?.textContent || node.getElementsByTagName('fechaReserva')[0]?.textContent || '';
              const estado = node.getElementsByTagNameNS('*', 'estado')[0]?.textContent || node.getElementsByTagName('estado')[0]?.textContent || '';
              const total = node.getElementsByTagNameNS('*', 'totalPagado')[0]?.textContent || node.getElementsByTagName('totalPagado')[0]?.textContent || '';
              const clienteNombre = node.getElementsByTagNameNS('*', 'clienteNombre')[0]?.textContent || node.getElementsByTagName('clienteNombre')[0]?.textContent || '';
              const paqueteNombre = node.getElementsByTagNameNS('*', 'paqueteNombre')[0]?.textContent || node.getElementsByTagName('paqueteNombre')[0]?.textContent || '';

              list.push({
                id: Number(id),
                fecha,
                estado,
                total: Number(total),
                clienteNombre,
                paqueteNombre
              });
            }
            resolve(list);
          } catch (err) {
            reject(err);
          }
        },
        error: (err) => {
          // If we got a 404/500, let's extract the response text if available
          if (err.error && typeof err.error === 'string' && err.error.includes('<SOAP-ENV:Fault')) {
            try {
              const parser = new DOMParser();
              const xmlDoc = parser.parseFromString(err.error, 'text/xml');
              const faultString = xmlDoc.getElementsByTagName('faultstring')[0]?.textContent;
              if (faultString) {
                reject(new Error(faultString));
                return;
              }
            } catch {}
          }
          reject(err);
        }
      });
    });
  }
}
