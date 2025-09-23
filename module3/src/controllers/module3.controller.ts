import { get,del,param,  HttpErrors,  Request,  RestBindings,} from '@loopback/rest';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';

import {AclRepository, UserRepository, ProductRepository} from 'auth-lib';
import * as jwt from 'jsonwebtoken';

const JWT_SECRET = 'myjwtsecret';

export class Module3Controller {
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