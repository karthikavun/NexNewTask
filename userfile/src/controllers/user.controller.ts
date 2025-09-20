import {post, requestBody} from '@loopback/rest';
import {repository} from '@loopback/repository';
import {UserRepository} from '../repositories';
import {User} from '../models';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcryptjs';
import {HttpErrors} from '@loopback/rest';

const JWT_SECRET = 'myjwtsecret'; 

export class UserController {
  constructor(
    @repository(UserRepository)
    public userRepository: UserRepository,
  ) {}

  @post('/signup')
  async signup(
    @requestBody() newUser: Omit<User, 'id'>,
  ): Promise<User> {
    try {
      if (!newUser.role) {
        throw new Error('Role is required (e.g., person1, person2, person3)');
      }
      if (!newUser.password) {
        throw new HttpErrors.BadRequest('Password is required');
}
      const hashedPassword = await bcrypt.hash(newUser.password, 10);
      return await this.userRepository.create({
        ...newUser,
        password: hashedPassword,
      });
    } catch (err) {
      console.error('Signup error:', err);
      throw err;
    }
  }
  @post('/login')
  async login(
    @requestBody() credentials: {name: string; password: string},
  ): Promise<{token: string}> {
    const foundUser = await this.userRepository.findOne({
      where: {name: credentials.name},
    });
    if (!foundUser) {
      throw new Error('User not found');
    }

    const passwordMatched = await bcrypt.compare(
      credentials.password,
      foundUser.password!,
    );
    if (!passwordMatched) {
      throw new Error('Invalid credentials');
    }
    const token = jwt.sign(
      {
        id: foundUser.id,
        name: foundUser.name,
        role: foundUser.role,
      },
      JWT_SECRET,
      {expiresIn: '1h'},
    );

    return {token};
  }
}
