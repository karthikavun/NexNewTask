import {BootMixin} from '@loopback/boot';
import {ApplicationConfig} from '@loopback/core';
import {
  RestExplorerBindings,
  RestExplorerComponent,
} from '@loopback/rest-explorer';
import {RepositoryMixin} from '@loopback/repository';
import {RestApplication} from '@loopback/rest';
import {ServiceMixin} from '@loopback/service-proxy';
import path from 'path';
import {MySequence} from './sequence';
import {AclRepository,UserRepository,ProductRepository} from 'auth-lib';
import {AclAuthorizerProvider} from 'auth-lib';
import {DbDataSource} from 'auth-lib';
import {JWTStrategy} from 'auth-lib';
import { AuthenticationComponent,registerAuthenticationStrategy } from '@loopback/authentication';
import { AuthorizationComponent ,AuthorizationTags} from '@loopback/authorization';
export {ApplicationConfig};

export class Module2Application extends BootMixin(
  ServiceMixin(RepositoryMixin(RestApplication)),
) {
  constructor(options: ApplicationConfig = {}) {
    super(options);
    this.component(AuthenticationComponent);
    registerAuthenticationStrategy(this, JWTStrategy);
    this.component(AuthorizationComponent);
    // Set up the custom sequence
    this.sequence(MySequence);
    this.bind('authentication.jwt-stategy').toClass(JWTStrategy);
    this.bind('authorization.acl-authorizer').toProvider(AclAuthorizerProvider).tag(AuthorizationTags.AUTHORIZER);
    this.repository(AclRepository);
    this.repository(UserRepository);
    this.repository(ProductRepository);
    this.dataSource(DbDataSource);

    // Set up default home page
    this.static('/', path.join(__dirname, '../public'));

    // Customize @loopback/rest-explorer configuration here
    this.configure(RestExplorerBindings.COMPONENT).to({
      path: '/explorer',
    });
    this.component(RestExplorerComponent);

    this.projectRoot = __dirname;
    // Customize @loopback/boot Booter Conventions here
    this.bootOptions = {
      controllers: {
        // Customize ControllerBooter Conventions here
        dirs: ['controllers'],
        extensions: ['.controller.js'],
        nested: true,
      },
    };
  }
}
