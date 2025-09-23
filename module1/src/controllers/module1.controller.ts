import {  get,  HttpErrors,  Request,  RestBindings,} from '@loopback/rest';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {AclRepository, UserRepository, ProductRepository} from 'auth-lib';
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
}