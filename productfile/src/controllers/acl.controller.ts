import {
  get,
  post,
  del,
  requestBody,
  param,
  HttpErrors,
  Request,
  RestBindings,
} from '@loopback/rest';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {AclRepository, UserRepository, ProductRepository} from '../repositories';
import * as jwt from 'jsonwebtoken';

const JWT_SECRET = 'myjwtsecret';

export class ProductController {
  constructor(
    @repository(AclRepository)
    public aclRepository: AclRepository,

    @repository(UserRepository)
    public userRepository: UserRepository,

    @repository(ProductRepository)
    public productRepository: ProductRepository,
  ) {}

  /** 🔑 Verify JWT token and return userId */
  private async verifyToken(authHeader?: string): Promise<number> {
    if (!authHeader) throw new HttpErrors.Unauthorized('No token provided');

    const token = authHeader.replace('Bearer ', '');
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      return decoded.id;
    } catch (err) {
      throw new HttpErrors.Unauthorized('Invalid token');
    }
  }

  /** 🔑 Check ACL permissions */
  private async checkAccess(
    role: string,
    property: string,
    accesstype: string,
  ): Promise<boolean> {
    const acl = await this.aclRepository.findOne({
      where: {principleid: role, property, accesstype},
    });
    if (!acl) return false;
    return acl.permission === 'ALLOW';
  }

  /** 📌 Get all products */
  @get('/products')
  async getProducts(
    @inject(RestBindings.Http.REQUEST) req: Request,
  ): Promise<any> {
    const userId = await this.verifyToken(req.headers.authorization);
    const user = await this.userRepository.findById(userId);
    const role = user.role;

    const allowed = await this.checkAccess(role, 'find', 'READ');
    if (!allowed) throw new HttpErrors.Forbidden('Access denied');

    const products = await this.productRepository.find();
    return {message: `Products list for ${role}`, products};
  }

  /** 📌 Create a product */
  @post('/products')
  async createProduct(
    @inject(RestBindings.Http.REQUEST) req: Request,
    @requestBody() body: any,
  ): Promise<any> {
    const userId = await this.verifyToken(req.headers.authorization);
    const user = await this.userRepository.findById(userId);
    const role = user.role;

    const allowed = await this.checkAccess(role, 'create', 'WRITE');
    if (!allowed) throw new HttpErrors.Forbidden('Access denied');

    const newProduct = await this.productRepository.create(body);
    return {message: `Product created by ${role}`, product: newProduct};
  }

  /** 📌 Get product by id */
  @get('/products/{id}')
  async getProductById(
    @inject(RestBindings.Http.REQUEST) req: Request,
    @param.path.number('id') id: number,
  ): Promise<any> {
    const userId = await this.verifyToken(req.headers.authorization);
    const user = await this.userRepository.findById(userId);
    const role = user.role;

    const allowed = await this.checkAccess(role, 'findById', 'READ');
    if (!allowed) throw new HttpErrors.Forbidden('Access denied');

    const product = await this.productRepository.findById(id);
    return {message: `Product details for ${role}`, product};
  }

  /** 📌 Delete product */
  @del('/products/{id}')
  async deleteProduct(
    @inject(RestBindings.Http.REQUEST) req: Request,
    @param.path.number('id') id: number,
  ): Promise<any> {
    const userId = await this.verifyToken(req.headers.authorization);
    const user = await this.userRepository.findById(userId);
    const role = user.role;

    const allowed = await this.checkAccess(role, 'delete', 'DELETE');
    if (!allowed) throw new HttpErrors.Forbidden('Access denied');

    await this.productRepository.deleteById(id);
    return {message: `Product ${id} deleted by ${role}`};
  }
}
